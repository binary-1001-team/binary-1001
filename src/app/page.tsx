import { redirect } from "next/navigation";

// Ana adres doğrudan panoya yönlenir.
export default function Home() {
  redirect("/dashboard");
}
