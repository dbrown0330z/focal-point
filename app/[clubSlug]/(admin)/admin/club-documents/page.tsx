import { listDocumentData } from './actions'
import ClubDocumentsClient from './ClubDocumentsClient'

export const dynamic = 'force-dynamic'

export default async function ClubDocumentsPage() {
  let data: Awaited<ReturnType<typeof listDocumentData>> = { folders: [], documents: [] }
  let setupNeeded = false
  try { data = await listDocumentData() } catch { setupNeeded = true }
  return <ClubDocumentsClient initialFolders={data.folders} initialDocuments={data.documents} setupNeeded={setupNeeded} />
}
