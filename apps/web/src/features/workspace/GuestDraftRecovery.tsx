import { useState } from "react";
import { useSession } from "../../session";
import { text, useLanguage } from "../../i18n";
import { draftKey, readDeviceDraft } from "./drafts";
export default function GuestDraftRecovery({
  revision,
  language,
  restore,
}: {
  revision: string;
  language: string;
  restore: (source: string) => boolean;
}) {
  const user = useSession(),
    { t } = useLanguage();
  const [guest, setGuest] = useState(() => {
    const { saved, recovery } = readDeviceDraft(
      draftKey("guest", revision, language),
    );
    return recovery ?? saved;
  });
  if (!user || user.isAnonymous || !guest) return null;
  return (
    <div className="notice">
      <p>
        {t(
          text(
            "Có bản nháp khách trên thiết bị này. Đọc vào editor để tiếp tục; bản này chưa được tải lên tài khoản.",
            "A guest draft is available on this device. Load it to continue; it has not been uploaded to your account.",
          ),
        )}
      </p>
      <button
        onClick={() => {
          if (
            window.confirm(
              t(
                text(
                  "Thay mã hiện tại bằng bản nháp khách? Bạn có thể hoàn tác sau khi đọc.",
                  "Replace current code with the guest draft? You can undo after loading.",
                ),
              ),
            )
          ) {
            if (restore(guest.source)) setGuest(null);
          }
        }}
      >
        {t(text("Đọc bản nháp khách", "Load guest draft"))}
      </button>
    </div>
  );
}
