import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { toast } from 'sonner';

export function InstallButton() {
  const { canInstall, promptInstall } = useApp();
  if (!canInstall) return null;

  const onClick = async () => {
    const ok = await promptInstall();
    if (ok) toast.success('Application installée');
  };

  return (
    <Button
      data-testid="install-app-btn"
      variant="outline"
      size="sm"
      onClick={onClick}
      className="h-9 gap-2 border-slate-300"
    >
      <Download className="h-4 w-4" />
      Installer l'app
    </Button>
  );
}
