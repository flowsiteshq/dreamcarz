import type { ReactNode } from "react";
import Navigation from "./Navigation";
import Footer from "./Footer";
import "./access.css";

type Props = {
  image: string;
  title: ReactNode;
  description: string;
  children: ReactNode;
};

export default function AccessFrame({
  image,
  title,
  description,
  children,
}: Props) {
  return (
    <div className="dc-site dc-access">
      <Navigation />
      <main>
        <div className="dc-wrap dc-access-layout">
          <div className="dc-access-photo">
            <img src={image} alt="" fetchPriority="high" />
          </div>
          <section className="dc-access-panel">
            <h1 className="dc-title">{title}</h1>
            <p className="dc-access-lead">{description}</p>
            {children}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
