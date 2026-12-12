// Discover filters (redesign, Dec 2026): the same saved preferences as
// Profile > Discovery preferences, opened as a modal from Discover.
import DiscoveryPreferencesScreen from "@/src/features/profile/screens/DiscoveryPreferencesScreen";

export default function FiltersRoute() {
  return <DiscoveryPreferencesScreen variant="filters" />;
}
