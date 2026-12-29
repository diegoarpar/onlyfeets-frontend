import InteractionsFeature from "../../features/interactions/interactions";
import Menu from "../../features/menu/menu";
import TerraAds from "../../features/ads/terraAds";

export default function Home() {
  return (
    <div>
      <Menu/>
      <InteractionsFeature/>
      <TerraAds/>
    </div>
  );
}
