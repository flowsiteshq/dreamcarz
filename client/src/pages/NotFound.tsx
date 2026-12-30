import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="dc-site">
      <Navigation />
      <main>
        <div className="dc-wrap grid gap-8 items-center py-14 lg:py-24 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="dc-eyebrow mb-5">Error 404</p>
            <h1 className="dc-title">
              Page <em>not found.</em>
            </h1>
            <p className="mt-5 mb-7 text-lg text-slate-600">
              This page has moved or the link is out of date.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className="dc-btn" href="/">
                Go home <ArrowRight size={18} />
              </Link>
              <Link className="dc-btn dc-outline" href="/fleet">
                Explore vehicles
              </Link>
            </div>
          </div>
          <img
            className="w-full rounded-3xl"
            src="/drives/midnight-drive.webp"
            alt="A white Chevrolet Traverse passing the city skyline beneath golden fireworks"
          />
        </div>
      </main>
      <Footer />
    </div>
  );
}
