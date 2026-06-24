export function Footer() {
  return (
    <footer className="flex h-8 shrink-0 items-center justify-center border-t text-[11px] text-muted-foreground">
      <span className="tabular-nums">
        V1 ·{" "}
        <a
          href="https://github.com/JeffreyHamilton6399"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground/70 hover:text-foreground"
        >
          Jeffrey Hamilton
        </a>
      </span>
    </footer>
  );
}
