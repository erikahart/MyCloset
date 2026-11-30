/**
 * My Closet uses @imgly/background-removal, which is licensed under the AGPL-3.0.
 * The AGPL asks that people using the app can get its source code — this link does that.
 */
export const SOURCE_URL = "https://github.com/erikahart/MyCloset";

export default function SourceFooter() {
  return (
    <footer className="mx-auto max-w-5xl px-6 pb-8 pt-4 text-xs text-ink-muted">
      My Closet is open source (AGPL-3.0) ·{" "}
      <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">Source code</a>
    </footer>
  );
}
