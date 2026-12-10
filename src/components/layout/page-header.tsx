interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, action }: PageHeaderProps) {
  return (
    <header className="flex items-end justify-between px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-4">
      <div>
        {eyebrow && (
          <p className="text-[13px] font-medium text-text-secondary mb-0.5">{eyebrow}</p>
        )}
        <h1 className="text-[28px] font-bold tracking-tight text-text-primary">{title}</h1>
      </div>
      {action}
    </header>
  );
}
