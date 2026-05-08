// src/components/layout/Footer.tsx
import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 mb-8">
          {/* Brand & Description */}
          <div className="col-span-1">
            <Link href="/" className="flex items-center mb-4">
              <span className="text-2xl font-bold text-teal-400">Krafft</span>
            </Link>
            <p className="text-gray-400 text-sm mb-4">
              Supporting local artisans and celebrating Bangladesh's rich craftsmanship.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-teal-400 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-teal-400 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2s9 5 20 5a9.5 9.5 0 00-9-5.5c4.75 2.25 7-7 7-7z" /></svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-teal-400 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v 3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
              </a>
            </div>
          </div>

          {/* Get to Know Us */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Get to Know Us
            </h3>
            <ul className="space-y-3">
              <li>
                <Link href="/about" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  About Krafft
                </Link>
              </li>
              <li>
                <Link href="/careers" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Careers
                </Link>
              </li>
              <li>
                <Link href="/press" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Press & News
                </Link>
              </li>
              <li>
                <Link href="/sustainability" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Sustainability
                </Link>
              </li>
            </ul>
          </div>

          {/* Shop */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Shop
            </h3>
            <ul className="space-y-3">
              <li>
                <Link href="/category/fashion" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Fashion
                </Link>
              </li>
              <li>
                <Link href="/category/beauty" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Beauty
                </Link>
              </li>
              <li>
                <Link href="/category/handcraft" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Handcraft
                </Link>
              </li>
              <li>
                <Link href="/deals" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Deals
                </Link>
              </li>
            </ul>
          </div>

          {/* For Sellers */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              For Sellers
            </h3>
            <ul className="space-y-3">
              <li>
                <Link href="/seller" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Sell on Krafft
                </Link>
              </li>
              <li>
                <Link href="/seller/dashboard" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Seller Dashboard
                </Link>
              </li>
              <li>
                <Link href="/seller-guides" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Seller Guides
                </Link>
              </li>
              <li>
                <Link href="/seller-resources" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Resources
                </Link>
              </li>
            </ul>
          </div>

          {/* Help & Support */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Help & Support
            </h3>
            <ul className="space-y-3">
              <li>
                <Link href="/contact" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Shipping Info
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="text-gray-400 hover:text-teal-400 transition-colors text-sm">
                  Track Order
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-700 my-8"></div>

        {/* Bottom Section */}
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="mb-4 md:mb-0">
            <p className="text-gray-400 text-sm">
              © 2026 Krafft Bangladesh. All rights reserved.
            </p>
          </div>

          <div className="flex flex-wrap justify-center md:justify-end gap-4 mb-4 md:mb-0">
            <Link href="/privacy" className="text-gray-400 hover:text-teal-400 text-sm transition-colors">
              Privacy Policy
            </Link>
            <span className="text-gray-600">|</span>
            <Link href="/terms" className="text-gray-400 hover:text-teal-400 text-sm transition-colors">
              Terms of Service
            </Link>
            <span className="text-gray-600">|</span>
            <Link href="/cookies" className="text-gray-400 hover:text-teal-400 text-sm transition-colors">
              Cookie Policy
            </Link>
          </div>

          {/* Language & Currency */}
          <div className="flex gap-4">
            <select className="bg-gray-800 text-gray-400 text-sm px-3 py-1 rounded hover:text-teal-400 border border-gray-700">
              <option>English</option>
              <option>Bengali</option>
            </select>
            <select className="bg-gray-800 text-gray-400 text-sm px-3 py-1 rounded hover:text-teal-400 border border-gray-700">
              <option>BDT - Taka</option>
              <option>USD - Dollar</option>
            </select>
          </div>
        </div>

        {/* Back to Top */}
        <div className="text-center mt-8 pt-6 border-t border-gray-700">
          <button className="text-gray-400 hover:text-teal-400 transition-colors text-sm flex items-center justify-center mx-auto">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m0 0l4 4m10-4v12m0 0l4-4m-4 4l-4-4" />
            </svg>
            Back to Top
          </button>
        </div>
      </div>
    </footer>
  )
}