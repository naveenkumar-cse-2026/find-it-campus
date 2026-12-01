import { useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../context/ToastContext';

const FAQS = [
  {
    q: 'Where do I drop off an item I found on campus?',
    a: 'You can log the found item on Find It Campus first, then drop it off at the Student Union Lost & Found Desk (Room 104) or any Campus Security kiosk. Staff will tag it with a custody bin ID.',
  },
  {
    q: 'Why are some item details hidden in public listings?',
    a: 'To prevent fraudulent claims, serial numbers, lock-screen images, and unique physical marks are kept private. Only campus administrators see them when verifying an ownership claim.',
  },
  {
    q: 'What do I need to bring when picking up an approved item?',
    a: 'Bring your physical Campus ID card (or government-issued photo ID) to the designated Security Desk. Staff will verify your identity and record a timestamped handover.',
  },
  {
    q: 'How long are unclaimed found items held in campus custody?',
    a: 'Standard found items are held for 90 days. High-value electronics and official IDs are held for 180 days before following university surplus or secure disposal policy.',
  },
];

export function ContactPage() {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Lost Item Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please fill in your name, campus email, and message.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.warning('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setName('');
      setEmail('');
      setMessage('');
      toast.success(
        'Your inquiry has been routed to the Campus Lost & Found Desk. We typically respond within 1 business day.',
        { title: 'Inquiry Sent' }
      );
    }, 450);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0A192F]">
      <Navbar />

      <PageTransition className="flex-1">
        {/* Header */}
        <section className="campus-hero-gradient border-b border-slate-200/80 dark:border-[#1E3A5F]">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6] dark:text-[#60A5FA]">
              Campus Support &amp; Security Desk
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0A192F] sm:text-4xl lg:text-5xl dark:text-white">
              Contact &amp; Help Center
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Need help with an active claim, physical pickup hours, or urgent campus security
              assistance? Reach our operations team below.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Contact Info Column */}
            <div className="space-y-4 lg:col-span-5">
              <Card>
                <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                  Campus Lost &amp; Found Office
                </h2>
                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6] dark:text-[#60A5FA]" />
                    <div>
                      <p className="font-semibold text-[#0A192F] dark:text-white">
                        Student Union Building, Room 104
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Main Campus Quad, Ground Floor
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6] dark:text-[#60A5FA]" />
                    <div>
                      <p className="font-semibold text-[#0A192F] dark:text-white">Desk Hours</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Mon–Fri: 8:00 AM – 6:00 PM • Sat: 10:00 AM – 2:00 PM
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6] dark:text-[#60A5FA]" />
                    <div>
                      <p className="font-semibold text-[#0A192F] dark:text-white">Email Support</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        support@finditcampus.edu
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6] dark:text-[#60A5FA]" />
                    <div>
                      <p className="font-semibold text-[#0A192F] dark:text-white">
                        Campus Security Non-Emergency
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">+1 (555) 014-8900</p>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="border-amber-200/80 bg-amber-50/50 dark:border-amber-500/30 dark:bg-amber-950/20">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0A192F] dark:text-white">
                      Urgent Security or Stolen Property
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      If you suspect theft, lost a master lab key, or have an immediate safety
                      concern, contact Campus Security Dispatch directly at ext. 911 or visit the
                      24/7 Public Safety Office.
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Inquiry Form */}
            <div className="lg:col-span-7">
              <Card>
                <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                  Send a Support Inquiry
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Have a question about an item in custody or claim verification? Message our desk.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Rivera"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0A192F] placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                      >
                        Campus Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="arivera@campus.edu"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0A192F] placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-topic"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                    >
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0A192F] focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    >
                      <option>Lost Item Inquiry</option>
                      <option>Claim Verification Status</option>
                      <option>Pickup Scheduling</option>
                      <option>Account or Portal Issue</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Include your report ID, building name, or question..."
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0A192F] placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={submitting}
                      rightIcon={<Send className="h-4 w-4" />}
                    >
                      Submit Inquiry
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div className="mt-14">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#3B82F6] dark:text-[#60A5FA]" />
              <h2 className="font-display text-2xl font-bold text-[#0A192F] dark:text-white">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-6 space-y-3">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <Card key={faq.q} padding="none" className="overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                    >
                      <span className="font-display text-sm font-semibold text-[#0A192F] sm:text-base dark:text-white">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#3B82F6]' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden border-t border-slate-100 dark:border-[#1E3A5F]"
                        >
                          <p className="px-6 py-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            {faq.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      </PageTransition>

      <Footer />
    </div>
  );
}
