export type PublishableDocument = {
  published: boolean;
};

export function filterPublishedDocuments<T extends PublishableDocument>(
  documents: readonly T[],
): T[] {
  return documents.filter((document) => document.published);
}