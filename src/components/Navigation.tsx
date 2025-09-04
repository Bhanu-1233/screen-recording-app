import React from 'react';
import { Button } from '@/components/ui/button';
import { Video, List } from 'lucide-react';

interface NavigationProps {
  currentPage: 'recorder' | 'recordings';
  onPageChange: (page: 'recorder' | 'recordings') => void;
}

const Navigation: React.FC<NavigationProps> = ({ currentPage, onPageChange }) => {
  return (
    <nav className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50">
      <div className="bg-gradient-glass backdrop-blur-xl border border-glass-border rounded-full p-2 shadow-glass">
        <div className="flex gap-2">
          <Button
            onClick={() => onPageChange('recorder')}
            variant={currentPage === 'recorder' ? 'default' : 'ghost'}
            size="sm"
            className={`rounded-full transition-all duration-300 ${
              currentPage === 'recorder' 
                ? 'bg-gradient-primary shadow-primary-glow' 
                : 'hover:bg-secondary'
            }`}
          >
            <Video className="h-4 w-4 mr-2" />
            Record
          </Button>
          <Button
            onClick={() => onPageChange('recordings')}
            variant={currentPage === 'recordings' ? 'default' : 'ghost'}
            size="sm"
            className={`rounded-full transition-all duration-300 ${
              currentPage === 'recordings' 
                ? 'bg-gradient-primary shadow-primary-glow' 
                : 'hover:bg-secondary'
            }`}
          >
            <List className="h-4 w-4 mr-2" />
            Recordings
          </Button>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;