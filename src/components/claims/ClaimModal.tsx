import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  ImagePlus,
  Link2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { submitClaim } from '../../services/claimsService';
import { fetchStudentDashboardData } from '../../services/itemsService';
import type { FoundItem, LostItem, PublicFoundItem } from '../../types/database';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

export interface ClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  foundItem: PublicFoundItem | FoundItem;
  defaultLostItemId?: string | null;
  onSuccess?: () => void;
}

interface PhotoPreview {
  file: File;
  url: string;
}

const MAX_SUPPORTING_PHOTOS = 4;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function ClaimModal({
  isOpen,
  onClose,
  foundItem,
  defaultLostItemId = null,
  onSuccess,
}: ClaimModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [identifyingProof, setIdentifyingProof] = useState('');
  const [lostItemId, setLostItemId] = useState<string>(defaultLostItemId ?? '');
  const [myLostItems, setMyLostItems] = useState<LostItem[]>([]);
  const [photos, setPhotos] = useState<PhotoPreview[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLostItemId(defaultLostItemId ?? '');
    setErrorMsg(null);

    if (!user) return;
    let active = true;
    fetchStudentDashboardData(user.id)
      .then((data) => {
        if (active) {
          setMyLostItems(data.lostItems);
        }
      })
      .catch(() => {
        // Optional dropdown; ignore load error
      });

    return () => {
      active = false;
    };
  }, [isOpen, user, defaultLostItemId]);

  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [photos]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    setErrorMsg(null);

    const valid: PhotoPreview[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) {
        setErrorMsg('Only image files (JPEG, PNG, WebP, GIF) are allowed.');
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setErrorMsg(`${file.name} exceeds the 5MB limit.`);
        continue;
      }
      if (photos.length + valid.length >= MAX_SUPPORTING_PHOTOS) {
        setErrorMsg(`You can attach up to ${MAX_SUPPORTING_PHOTOS} supporting photos.`);
        break;
      }
      valid.push({ file, url: URL.createObjectURL(file) });
    }

    if (valid.length > 0) {
      setPhotos((prev) => [...prev, ...valid]);
    }
    e.target.value = '';
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleClose = () => {
    if (submitting) return;
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setErrorMsg('Please sign in to submit an ownership claim.');
      return;
    }

    if (identifyingProof.trim().length < 10) {
      setErrorMsg(
        'Please provide at least 10 characters of identifying proof so staff can verify ownership.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitClaim({
        foundItemId: foundItem.id,
        lostItemId: lostItemId || null,
        claimantId: user.id,
        identifyingProof: identifyingProof.trim(),
        supportingPhotos: photos.map((p) => p.file),
      });

      toast.success(
        `Claim ${created.claim_code} submitted for verification.`,
        { title: 'Claim Submitted' }
      );

      setIdentifyingProof('');
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      setPhotos([]);
      onSuccess?.();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to submit claim.';
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title={`Claim Item: ${foundItem.item_name}`}
      description={`Reference ${foundItem.report_code} • Provide private details that prove this item belongs to you.`}
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-[#3B82F6]/25 bg-[#DBEAFE]/40 p-3 text-xs text-[#0A192F] dark:border-[#3B82F6]/30 dark:bg-[#1E3A5F]/40 dark:text-slate-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6] dark:text-[#60A5FA]" />
          <span>
            Claims are reviewed by campus administrators and verified against hidden
            identifying details before handover.
          </span>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="claim-identifying-proof"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Identifying Proof <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="claim-identifying-proof"
            rows={4}
            required
            value={identifyingProof}
            onChange={(e) => setIdentifyingProof(e.target.value)}
            placeholder="Describe unique marks, serial number, contents, or purchase details not shown publicly"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
          />
        </div>

        {myLostItems.length > 0 && (
          <div>
            <label
              htmlFor="claim-lost-item-link"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              <Link2 className="h-4 w-4 text-[#3B82F6]" />
              Link to Your Lost Report (Optional)
            </label>
            <select
              id="claim-lost-item-link"
              value={lostItemId}
              onChange={(e) => setLostItemId(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
            >
              <option value="">Do not link a lost report</option>
              {myLostItems.map((lost) => (
                <option key={lost.id} value={lost.id}>
                  {lost.report_code} — {lost.item_name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Supporting Proof Photos (Optional, up to {MAX_SUPPORTING_PHOTOS})
          </span>
          <label
            htmlFor="claim-supporting-photos"
            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 transition-colors hover:border-[#3B82F6] dark:border-[#1E3A5F] dark:bg-[#0A192F]/60 dark:text-slate-300"
          >
            <ImagePlus className="h-4 w-4 text-[#3B82F6]" />
            <span>Attach receipt, serial photo, or prior picture</span>
            <input
              id="claim-supporting-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {photos.length > 0 && (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {photos.map((photo, index) => (
                <div
                  key={photo.url}
                  className="relative overflow-hidden rounded-lg border border-slate-200 dark:border-[#1E3A5F]"
                >
                  <img
                    src={photo.url}
                    alt={`Supporting proof ${index + 1}`}
                    className="h-16 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    aria-label={`Remove supporting photo ${index + 1}`}
                    className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end dark:border-[#1E3A5F]">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Submit Ownership Claim
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default ClaimModal;
