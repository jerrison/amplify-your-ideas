import { demoConfigured } from "@/lib/server-session";
import RadarApp from "./components/RadarApp";

export default function Home() {
  return <RadarApp demoAvailable={demoConfigured()} />;
}
