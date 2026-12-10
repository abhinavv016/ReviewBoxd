import { fetchContent, Content } from "@/lib/fetchContent";
import SearchResult from "./searchResult";

export default async function SearchPage({ params }: { params: Promise<{ query: string }> }) {
  const { query } = await params;
  const decodedQuery = decodeURIComponent(query);
  const contents: Content[] = await fetchContent(decodedQuery);

  return <SearchResult decodedQuery={decodedQuery} contents={contents} />;
}