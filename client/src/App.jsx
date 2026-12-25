import React, { useState, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import BookDetailsModal from './components/BookDetailsModal.jsx';
import SearchModal from './components/SearchModal.jsx';
import AuthModal from './components/AuthModal.jsx';

import HomePage from './pages/HomePage.jsx';
import CategoryPage from './pages/CategoryPage.jsx';
import AllBooksPage from './pages/AllBooksPage.jsx';
import ReaderPage from './pages/ReaderPage.jsx';
import MyLibraryPage from './pages/MyLibraryPage.jsx';
import BookmarksPage from './pages/BookmarksPage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';

export default function App() {
  const [selectedBook, setSelectedBook] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const isReader = location.pathname.startsWith('/read/');

  // Global Ctrl/Cmd+K search shortcut
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <Navbar onOpenSearch={() => setSearchOpen(true)} />

      <main className="app-main">
        <Routes>
          <Route path="/" element={<HomePage onSelectBook={setSelectedBook} />} />
          <Route path="/books" element={<AllBooksPage onSelectBook={setSelectedBook} />} />
          <Route path="/category/:slug" element={<CategoryPage onSelectBook={setSelectedBook} />} />
          <Route path="/read/:id" element={<ReaderPage />} />
          <Route path="/library" element={<MyLibraryPage onSelectBook={setSelectedBook} />} />
          <Route path="/bookmarks" element={<BookmarksPage />} />
          <Route path="/search" element={<SearchPage onSelectBook={setSelectedBook} />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<HomePage onSelectBook={setSelectedBook} />} />
        </Routes>
      </main>

      {!isReader && <Footer />}

      {selectedBook && (
        <BookDetailsModal
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
        />
      )}

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectBook={setSelectedBook}
      />

      <AuthModal />
    </div>
  );
}
