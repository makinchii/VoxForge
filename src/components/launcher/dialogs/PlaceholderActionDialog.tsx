import { AppDialog } from "@/components/ui/AppDialog";

type PlaceholderActionDialogProps = {
  open: boolean;
  title: string;
  message: string;
  onClose: () => void;
};

export function PlaceholderActionDialog({
  open,
  title,
  message,
  onClose,
}: PlaceholderActionDialogProps) {
  return (
    <AppDialog onClose={onClose} open={open} title={title}>
      <p>{message}</p>
      <p className="mt-3 text-xs text-zinc-500">
        This stays as an in-app VoxForge dialog over the persistent workspace.
      </p>
    </AppDialog>
  );
}
