import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Download, Calendar, HardDrive, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Recording {
  id: string;
  filename: string;
  size: number;
  created_at: string;
  file_url: string;
  duration?: number;
}


const RecordingsList = () => {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRecordings = async () => {
    try {
      const { data, error } = await supabase
        .from('recordings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRecordings(data || []);
    } catch (error) {
      console.error('Error fetching recordings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecordings();
  }, []);
  const formatFileSize = (bytes: number) => {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-background p-6 pt-24">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Your Recordings
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage and view your recorded content
            </p>
          </div>
          <Button onClick={fetchRecordings} variant="outline" size="sm" disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Recordings Grid */}
        <div className="space-y-4">
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin mx-auto h-8 w-8 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
          <p className="text-muted-foreground">Loading recordings...</p>
        </div>
      ) : recordings.length === 0 ? (
            <Card className="p-12 text-center bg-gradient-glass border-glass-border backdrop-blur-xl shadow-glass">
              <div className="space-y-4">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                  <Play className="h-8 w-8 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">No recordings yet</h3>
                  <p className="text-muted-foreground">Start recording to see your content here</p>
                </div>
              </div>
            </Card>
          ) : (
            recordings.map((recording) => (
              <Card key={recording.id} className="p-6 bg-gradient-glass border-glass-border backdrop-blur-xl shadow-glass hover:shadow-primary-glow transition-all duration-300">
                <div className="flex items-center justify-between">
                  {/* Recording Info */}
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-2">{recording.filename}</h3>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <HardDrive className="h-4 w-4" />
                        {formatFileSize(recording.size)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {formatDate(recording.created_at)}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <Button
                      size="sm"
                      className="bg-gradient-primary hover:shadow-primary-glow"
                      onClick={() => recording.file_url && window.open(recording.file_url, '_blank')}
                    >
                      <Play className="h-4 w-4 mr-2" />
                      Play
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-accent text-accent hover:bg-accent hover:text-accent-foreground"
                      onClick={() => {
                        if (recording.file_url) {
                          const a = document.createElement('a');
                          a.href = recording.file_url;
                          a.download = recording.filename;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                        }
                      }}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </div>

                {/* Preview Thumbnail */}
                <div className="mt-4 rounded-lg overflow-hidden bg-secondary h-32 flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <Play className="h-8 w-8 mx-auto mb-2" />
                    <p className="text-sm">Video Preview</p>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Stats */}
        {recordings.length > 0 && (
          <Card className="mt-8 p-6 bg-gradient-glass border-glass-border backdrop-blur-xl shadow-glass">
            <div className="flex justify-between items-center text-center">
              <div>
                <p className="text-2xl font-bold text-primary">{recordings.length}</p>
                <p className="text-sm text-muted-foreground">Total Recordings</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-accent">
                  {formatFileSize(recordings.reduce((sum, r) => sum + r.size, 0))}
                </p>
                <p className="text-sm text-muted-foreground">Total Size</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">180s</p>
                <p className="text-sm text-muted-foreground">Max Duration</p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default RecordingsList;