import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import ProjectCalendar from '@/components/ProjectCalendar';
import { useApp } from '@/context/AppContext';
import { Calendar as CalendarIcon } from 'lucide-react';

export default function CalendarModal({ isOpen, onClose, roleFilter }) {
  const { fetchProjectDeadlines } = useApp();
  const navigate = useNavigate();
  const [deadlineEvents, setDeadlineEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch deadlines when modal opens
  useEffect(() => {
    if (isOpen) {
      const loadDeadlines = async () => {
        setIsLoading(true);
        setDeadlineEvents([]); // Clear previous data
        try {
          console.log('CalendarModal: Starting to fetch deadlines...');
          console.log('CalendarModal: Role filter:', roleFilter);
          
          const deadlines = await fetchProjectDeadlines();
          console.log('CalendarModal: Raw API response:', deadlines);
          console.log('CalendarModal: Response type:', Array.isArray(deadlines) ? 'Array' : typeof deadlines);
          console.log('CalendarModal: Response length:', deadlines?.length || 0);
          
          if (!Array.isArray(deadlines)) {
            console.error('CalendarModal: API did not return an array:', deadlines);
            setDeadlineEvents([]);
            setIsLoading(false);
            return;
          }
          
          // Filter based on role if specified
          let filteredDeadlines = deadlines || [];
          if (roleFilter === 'owner') {
            filteredDeadlines = deadlines.filter((d) => d.role === 'owner');
            console.log('CalendarModal: Filtered for owner role:', filteredDeadlines.length);
          } else if (roleFilter === 'admin') {
            filteredDeadlines = deadlines.filter((d) => d.role === 'admin' || d.role === 'owner');
            console.log('CalendarModal: Filtered for admin role:', filteredDeadlines.length);
          }
          // If no roleFilter, show all (for members)
          
          // Log each deadline for debugging
          filteredDeadlines.forEach((deadline, index) => {
            console.log(`CalendarModal: Deadline ${index + 1}:`, {
              id: deadline.id,
              title: deadline.title,
              deadline: deadline.deadline,
              deadlineType: typeof deadline.deadline,
              role: deadline.role,
              isValidDate: deadline.deadline ? !isNaN(new Date(deadline.deadline).getTime()) : false
            });
          });
          
          console.log('CalendarModal: Final filtered deadlines:', filteredDeadlines);
          setDeadlineEvents(filteredDeadlines);
        } catch (error) {
          console.error('CalendarModal: Failed to load deadlines:', error);
          console.error('CalendarModal: Error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name
          });
          setDeadlineEvents([]);
        } finally {
          setIsLoading(false);
        }
      };
      loadDeadlines();
    } else {
      // Clear events when modal closes
      setDeadlineEvents([]);
    }
  }, [isOpen, fetchProjectDeadlines, roleFilter]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl w-[95vw] max-h-[95vh] overflow-y-auto p-0 sm:p-6">
        <DialogHeader className="px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <CalendarIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-2xl">Project Deadlines Calendar</DialogTitle>
              <DialogDescription>
                {roleFilter === 'owner' && 'View all your project deadlines'}
                {roleFilter === 'admin' && 'View deadlines for projects you manage'}
                {!roleFilter && 'View all project deadlines you\'re part of'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="px-6 pb-6">
          {isLoading ? (
            <div className="h-[600px] flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading deadlines...</p>
              </div>
            </div>
          ) : deadlineEvents.length === 0 ? (
            <div className="h-[600px] flex items-center justify-center border border-gray-200 rounded-lg bg-gray-50">
              <div className="text-center text-gray-500 max-w-md">
                <CalendarIcon className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium mb-2">No project deadlines found</p>
                <p className="text-sm mb-4">
                  {roleFilter === 'owner' && 'You don\'t have any projects with deadlines set.'}
                  {roleFilter === 'admin' && 'Projects you manage don\'t have deadlines set.'}
                  {!roleFilter && 'Your projects don\'t have deadlines set.'}
                </p>
                <p className="text-xs text-gray-400">
                  To add deadlines, edit your projects and set a deadline date.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <ProjectCalendar 
                events={deadlineEvents} 
                onEventClick={(projectId) => {
                  // Close modal and navigate to project
                  onClose();
                  navigate(`/project/${projectId}`);
                }}
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

