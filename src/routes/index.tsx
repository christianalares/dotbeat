import { createRoute } from '@tanstack/react-router'
import { rootRoute } from './__root'
import { TopBar } from '../components/TopBar'
import { ReferencePanel } from '../components/ReferencePanel'
import { GameGrid } from '../components/GameGrid'
import { BottomControls } from '../components/BottomControls'
import { WinModal } from '../components/WinModal'

function GamePage() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-bg-primary">
      <div className="w-full max-w-[440px] min-h-dvh flex flex-col bg-bg-primary">
        <TopBar />
        <ReferencePanel />
        <GameGrid />
        <BottomControls />
        <WinModal />
      </div>
    </div>
  )
}

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: GamePage,
})
