import { redirect } from "next/navigation";

/** Bookmarks and notes now live in My Quran. Kept so old links keep working. */
export default function BookmarksRedirect() {
  redirect("/my-quran");
}
