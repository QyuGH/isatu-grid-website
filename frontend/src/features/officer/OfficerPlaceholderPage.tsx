import { OfficerPageShell } from '../../components/officer/OfficerPageShell';

interface OfficerPlaceholderPageProps {
  title: string;
  description: string;
}

export function OfficerPlaceholderPage({ title, description }: OfficerPlaceholderPageProps) {
  return (
    <OfficerPageShell title={title} description={description}>
      <p className="body-sm text-neutral-500">Not implemented yet.</p>
    </OfficerPageShell>
  );
}
