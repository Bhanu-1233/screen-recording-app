import React, { useState } from 'react';
import ScreenRecorder from '@/components/ScreenRecorder';
import RecordingsList from '@/components/RecordingsList';
import Navigation from '@/components/Navigation';

type Page = 'recorder' | 'recordings';

const App = () => {
  const [currentPage, setCurrentPage] = useState<Page>('recorder');

  return (
    <div className="relative">
      <Navigation currentPage={currentPage} onPageChange={setCurrentPage} />
      
      {currentPage === 'recorder' ? (
        <ScreenRecorder />
      ) : (
        <RecordingsList />
      )}
    </div>
  );
};

export default App;