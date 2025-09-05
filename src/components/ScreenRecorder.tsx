import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Play, Square, Download, Upload, Mic, MicOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

type RecordingState = 'idle' | 'recording' | 'stopped' | 'processing';

const ScreenRecorder = () => {
  const [state, setState] = useState<RecordingState>('idle');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [micEnabled, setMicEnabled] = useState(true);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  
  const { toast } = useToast();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startRecording = useCallback(async () => {
    try {
      setState('processing');
      
      // Request screen capture
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });

      let finalStream = displayStream;

      // Add microphone if enabled
      if (micEnabled) {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const audioTracks = audioStream.getAudioTracks();
          audioTracks.forEach(track => finalStream.addTrack(track));
        } catch (err) {
          console.warn('Could not access microphone:', err);
          toast({
            title: "Microphone access failed",
            description: "Recording without microphone audio",
            variant: "destructive"
          });
        }
      }

      streamRef.current = finalStream;
      
      const mediaRecorder = new MediaRecorder(finalStream, {
        mimeType: 'video/webm;codecs=vp8,opus'
      });
      
      const chunks: BlobPart[] = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        setRecordedBlob(blob);
        setState('stopped');
        
        if (videoPreviewRef.current) {
          videoPreviewRef.current.src = URL.createObjectURL(blob);
        }
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setState('recording');
      
      // Start timer
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= 180) { // 3 minutes limit
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
      
      toast({
        title: "Recording started",
        description: "Screen recording is now active"
      });
      
    } catch (err) {
      console.error('Error starting recording:', err);
      setState('idle');
      toast({
        title: "Recording failed",
        description: "Could not start screen recording. Make sure you grant permission.",
        variant: "destructive"
      });
    }
  }, [micEnabled, toast]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && state === 'recording') {
      setState('processing');
      mediaRecorderRef.current.stop();
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      toast({
        title: "Recording stopped",
        description: "Processing your recording..."
      });
    }
  }, [state, toast]);

  const downloadRecording = useCallback(() => {
    if (recordedBlob) {
      const url = URL.createObjectURL(recordedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `screen-recording-${new Date().toISOString().slice(0, 19)}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Download started",
        description: "Your recording is being downloaded"
      });
    }
  }, [recordedBlob, toast]);

  const resetRecording = useCallback(() => {
    setRecordedBlob(null);
    setRecordingTime(0);
    setState('idle');
    
    if (videoPreviewRef.current) {
      videoPreviewRef.current.src = '';
    }
  }, []);

  const uploadRecording = useCallback(async () => {
    if (!recordedBlob) return;

    setState('processing');
    
    try {
      // Generate unique filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `recording-${timestamp}.webm`;
      
      // Upload file to Supabase storage
      const { data: fileData, error: uploadError } = await supabase.storage
        .from('recordings')
        .upload(filename, recordedBlob, {
          contentType: 'video/webm',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('recordings')
        .getPublicUrl(filename);

      // Save metadata to database
      const { error: dbError } = await supabase
        .from('recordings')
        .insert({
          filename: filename,
          size: recordedBlob.size,
          duration: Math.floor(recordingTime),
          file_path: fileData.path,
          file_url: publicUrl
        });

      if (dbError) throw dbError;

      setState('idle');
      toast({
        title: "Upload successful!",
        description: "Your recording has been saved to the cloud.",
      });
      
      // Reset recording state after successful upload
      resetRecording();
      
    } catch (error) {
      console.error('Upload error:', error);
      setState('stopped');
      toast({
        title: "Upload failed",
        description: "There was an error uploading your recording.",
        variant: "destructive"
      });
    }
  }, [recordedBlob, recordingTime, resetRecording, toast]);


  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-2xl p-8 bg-gradient-glass border-glass-border backdrop-blur-xl shadow-glass">
        <div className="text-center space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Screen Recorder
            </h1>
            <p className="text-muted-foreground mt-2">
              Record your screen with crystal clear quality
            </p>
          </div>

          {/* Recording Controls */}
          <div className="space-y-6">
            {/* Timer */}
            <div className="text-center">
              <div className={`text-6xl font-mono font-bold transition-colors duration-300 ${
                state === 'recording' ? 'text-recording' : 'text-muted-foreground'
              }`}>
                {formatTime(recordingTime)}
              </div>
              {state === 'recording' && (
                <div className="text-sm text-recording mt-2 animate-pulse">
                  ● REC
                </div>
              )}
            </div>

            {/* Main Record Button */}
            <div className="flex justify-center">
              {state === 'idle' ? (
                <Button
                  onClick={startRecording}
                  size="lg"
                  className="h-24 w-24 rounded-full bg-gradient-primary hover:shadow-primary-glow transition-all duration-300"
                  disabled={false}
                >
                  <Play className="h-8 w-8" fill="currentColor" />
                </Button>
              ) : state === 'recording' ? (
                <Button
                  onClick={stopRecording}
                  size="lg"
                  className="h-24 w-24 rounded-full bg-gradient-recording hover:shadow-recording transition-all duration-300 animate-pulse"
                >
                  <Square className="h-8 w-8" fill="currentColor" />
                </Button>
              ) : (
                <Button
                  onClick={resetRecording}
                  size="lg"
                  className="h-24 w-24 rounded-full bg-gradient-primary hover:shadow-primary-glow transition-all duration-300"
                  disabled={state === 'processing'}
                >
                  <Play className="h-8 w-8" fill="currentColor" />
                </Button>
              )}
            </div>

            {/* Microphone Toggle */}
            {state === 'idle' && (
              <div className="flex justify-center">
                <Button
                  onClick={() => setMicEnabled(!micEnabled)}
                  variant="outline"
                  className={`transition-colors duration-300 ${
                    micEnabled ? 'border-primary text-primary' : 'border-muted text-muted-foreground'
                  }`}
                >
                  {micEnabled ? <Mic className="h-4 w-4 mr-2" /> : <MicOff className="h-4 w-4 mr-2" />}
                  {micEnabled ? 'Microphone On' : 'Microphone Off'}
                </Button>
              </div>
            )}

            {/* Recording Actions */}
            {state === 'stopped' && recordedBlob && (
              <div className="space-y-4">
                {/* Video Preview */}
                <div className="rounded-lg overflow-hidden bg-secondary">
                  <video
                    ref={videoPreviewRef}
                    controls
                    className="w-full h-64 object-cover"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4 justify-center">
                  <Button
                    onClick={downloadRecording}
                    variant="outline"
                    className="border-accent text-accent hover:bg-accent hover:text-accent-foreground"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  <Button
                    onClick={uploadRecording}
                    className="bg-gradient-primary hover:shadow-primary-glow"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload
                  </Button>
                </div>
              </div>
            )}

            {/* Status Messages */}
            {state === 'processing' && (
              <div className="text-center text-processing animate-pulse">
                Processing...
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ScreenRecorder;