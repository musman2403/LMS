import { useState } from 'react'
import { FaqAndDemo } from '../components/FaqAndDemo.tsx'
import { HeroSection } from '../components/HeroSection.tsx'
import { PlansSection } from '../components/PlansSection.tsx'
import { PlatformLayers } from '../components/PlatformLayers.tsx'
import { RoleExplorer } from '../components/RoleExplorer.tsx'

export function HomePage() {
  const [selectedPlan, setSelectedPlan] = useState('Multi-Campus Network')

  return (
    <>
      <HeroSection />
      <PlatformLayers />
      <RoleExplorer />
      <PlansSection onSelectPlan={setSelectedPlan} />
      <FaqAndDemo selectedPlan={selectedPlan} />
    </>
  )
}
