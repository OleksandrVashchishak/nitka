// Тост «… · Скасувати» розсадки: довший за звичайну пілюлю, щоб устигнути натиснути.
import { toast } from "@/lib/toast";

const UNDO_DURATION = 5000;

export function undoToast(message: string, undo: () => void) {
  toast.action(message, { label: "Скасувати", onClick: undo }, { duration: UNDO_DURATION });
}
