import { Button } from "@/ui/Shell";

/** Shown for an address that does not exist. */
export default function NotFound() {
  return (
    <main className="contact">
      <h1 className="big">This page is not here.</h1>
      <p className="lead">The address is wrong, or the page has moved.</p>
      <div className="acts">
        <Button href="/">Go to the first page</Button>
      </div>
    </main>
  );
}
