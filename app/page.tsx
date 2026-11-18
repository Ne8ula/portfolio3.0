import { FeedStage } from '@/components/feed/stage/feed-stage'

// Home: the FEED TABLE stage (docs/redesign-v4/direction.md §2, §7). The stage
// is server-rendered in its rest state S0; `?view=` and `?record=` are read on
// the client so this route stays static.
export default function Home() {
  return <FeedStage />
}
