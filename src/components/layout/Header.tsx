'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Button } from '../ui/button'

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isAccountOpen, setIsAccountOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  return (
    <header className="bg-gradient-to-b from-gray-900 to-gray-800 text-white shadow-lg">
      {/* Top Bar */}
      <div className="border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-10 text-xs">
            <div className="flex space-x-4">
              <Link href="/" className="hover:text-teal-400 transition-colors">
                Deliver to Bangladesh
              </Link>
            </div>
            <div className="flex space-x-4">
              <button className="hover:text-teal-400 transition-colors">Help Center</button>
              <button className="hover:text-teal-400 transition-colors">Track Orders</button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center flex-shrink-0 mr-4">
            <div className="text-3xl font-bold text-teal-400">Krafft</div>
            <span className="ml-2 text-xs">Shop Local</span>
          </Link>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 mx-4 max-w-md">
            <div className="flex w-full">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-4 py-2 text-gray-900 rounded-l-full focus:outline-none"
              />
              <button className="bg-teal-500 hover:bg-teal-600 px-4 py-2 rounded-r-full transition-colors">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </div>
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center space-x-6">
            {/* Account Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsAccountOpen(!isAccountOpen)}
                className="hover:text-teal-400 transition-colors text-sm"
              >
                <div className="text-xs text-gray-300">Hello, Sign In</div>
                <div className="font-semibold flex items-center">
                  Account <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                </div>
              </button>
              {isAccountOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white text-gray-900 rounded shadow-lg z-50">
                  <Link href="/login" className="block px-4 py-2 hover:bg-gray-100">Sign In</Link>
                  <Link href="/signup" className="block px-4 py-2 hover:bg-gray-100">Create Account</Link>
                  <Link href="/creator/onboarding" className="block px-4 py-2 hover:bg-gray-100 border-t">Become a Seller</Link>
                </div>
              )}
            </div>

            {/* Orders */}
            <Link href="/orders" className="text-sm hover:text-teal-400 transition-colors">
              <div className="text-xs text-gray-300">Returns</div>
              <div className="font-semibold">Orders</div>
            </Link>

            {/* Cart */}
            <Link href="/checkout" className="flex items-center hover:text-teal-400 transition-colors">
              <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
                <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
              <span className="ml-1 font-semibold">Cart</span>
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 text-white hover:bg-gray-700 rounded"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {/* Category Bar */}
        <div className="hidden md:flex space-x-6 h-10 items-center border-t border-gray-700 text-sm">
          <Link href="/" className="hover:text-teal-400 transition-colors">All</Link>
          <Link href="/category/fashion" className="hover:text-teal-400 transition-colors">Fashion</Link>
          <Link href="/category/beauty" className="hover:text-teal-400 transition-colors">Beauty</Link>
          <Link href="/category/handcraft" className="hover:text-teal-400 transition-colors">Handcraft</Link>
          <Link href="/deals" className="hover:text-teal-400 transition-colors font-semibold">Deals</Link>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-gray-700 py-4 pb-4">
            <nav className="flex flex-col space-y-3">
              <Link href="/" className="text-white hover:text-teal-400 transition-colors px-4">Home</Link>
              <Link href="/category/fashion" className="text-white hover:text-teal-400 transition-colors px-4">Fashion</Link>
              <Link href="/category/beauty" className="text-white hover:text-teal-400 transition-colors px-4">Beauty</Link>
              <Link href="/category/handcraft" className="text-white hover:text-teal-400 transition-colors px-4">Handcraft</Link>
              <Link href="/login" className="text-white hover:text-teal-400 transition-colors px-4 border-t border-gray-700 pt-3 mt-2">Sign In</Link>
              <Link href="/creator/onboarding" className="text-white hover:text-teal-400 transition-colors px-4">Become a Seller</Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}