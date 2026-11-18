import { DocumentFrame, FormPerf, Stub } from '@/components/print'

export default function NotFound() {
  return <DocumentFrame place="No such sheet">
    <div className="error-head sheet-inset"><h1 className="display">No such sheet</h1><Stub href="/" icon="back">Back to the desk</Stub></div>
    <FormPerf label="End of sheet" />
  </DocumentFrame>
}
