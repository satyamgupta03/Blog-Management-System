import { BookOpen, Twitter, Github, Linkedin } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-6 h-6 text-blue-500" />
              <span className="font-serif font-bold text-xl text-white">BlogManager</span>
            </div>
            <p className="text-sm leading-relaxed max-w-xs">
              A modern content publishing platform for writers and creators to share their stories with the world.
            </p>
            <div className="flex gap-3 mt-4">
              <a href="#" className="p-2 rounded-lg hover:bg-gray-800 transition-colors"><Twitter className="w-4 h-4" /></a>
              <a href="#" className="p-2 rounded-lg hover:bg-gray-800 transition-colors"><Github className="w-4 h-4" /></a>
              <a href="#" className="p-2 rounded-lg hover:bg-gray-800 transition-colors"><Linkedin className="w-4 h-4" /></a>
            </div>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/posts" className="hover:text-white transition-colors">Articles</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Start Writing</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm">Account</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-white transition-colors">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Register</Link></li>
              <li><Link to="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p className="text-xs">© {new Date().getFullYear()} BlogManager. All rights reserved.</p>
          <p className="text-xs">Built with Spring Boot 3 + React + MongoDB</p>
        </div>
      </div>
    </footer>
  );
}
