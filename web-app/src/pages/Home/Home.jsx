import { useState } from "react";
import CategoryNav from "../../components/home/CategoryNav";
import FeaturedBento from "../../components/home/FeaturedBento";
import HeroSection from "../../components/home/HeroSection";
import PCBuilderSection from "../../components/home/PCBuilderSection";
import StoreCommitments from "../../components/home/StoreCommitments";
import UseCaseSection from "../../components/home/UseCaseSection";
import ProductCatalogSection from "../../components/product/ProductCatalogSection";
import "./Home.css";

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("all");

  return (
    <div className="home">
      <HeroSection />
      <CategoryNav activeCategory={activeCategory} onSelectCategory={setActiveCategory} />
      <FeaturedBento onSelectCategory={setActiveCategory} />
      <ProductCatalogSection
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />
      <PCBuilderSection />
      <UseCaseSection onSelectCategory={setActiveCategory} />
      <StoreCommitments />
    </div>
  );
}
