/**
 * Server-side idempotent Admin & Staff provisioning script for Find It Campus.
 *
 * Usage (server/CI environment only - NEVER expose SUPABASE_SERVICE_ROLE_KEY in frontend):
 *   SUPABASE_URL=https://xxx.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
 *   ADMIN_EMAIL=admin@finditcampus.edu \
 *   ADMIN_PASSWORD=... \
 *   STAFF_EMAIL=staff@finditcampus.edu \
 *   STAFF_PASSWORD=... \
 *   node scripts/provision-admin-staff.mjs
 */

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function generateStrongPassword() {
  return `${crypto.randomBytes(12).toString('base64url')}!9A`;
}

async function ensureRoleAccount({ email, password, fullName, studentId, department, role }) {
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id, email, role')
    .eq('email', email)
    .maybeSingle();

  if (existingProfile) {
    if (existingProfile.role !== role) {
      const { error: roleErr } = await supabase
        .from('profiles')
        .update({ role, is_active: true })
        .eq('id', existingProfile.id);
      if (roleErr) throw roleErr;
    }
    console.log(`[idempotent] Account ${email} already exists with role=${role}.`);
    return { email, created: false };
  }

  const finalPassword = password || generateStrongPassword();
  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email,
    password: finalPassword,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      student_id: studentId,
      department,
      role,
    },
  });

  if (createErr) throw createErr;

  const { error: promoteErr } = await supabase
    .from('profiles')
    .update({ role, is_active: true })
    .eq('id', created.user.id);

  if (promoteErr) throw promoteErr;

  console.log(`[created] ${role.toUpperCase()} account created for ${email}.`);
  return { email, created: true };
}

await ensureRoleAccount({
  email: process.env.ADMIN_EMAIL || 'admin@finditcampus.edu',
  password: process.env.ADMIN_PASSWORD,
  fullName: 'Campus System Administrator',
  studentId: 'ADMIN-001',
  department: 'Campus Administration',
  role: 'admin',
});

await ensureRoleAccount({
  email: process.env.STAFF_EMAIL || 'staff@finditcampus.edu',
  password: process.env.STAFF_PASSWORD,
  fullName: 'Campus Security Staff',
  studentId: 'STAFF-001',
  department: 'Campus Security & Lost-Found Desk',
  role: 'staff',
});
