import React, { useMemo } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useNavigate } from 'react-router-dom';

const localizer = momentLocalizer(moment);

// Color mapping for different roles
const roleColors = {
  owner: '#9333ea', // purple
  admin: '#3b82f6', // blue
  member: '#10b981', // green
};

export default function ProjectCalendar({ events, onEventClick }) {
  const navigate = useNavigate();

  // Transform project deadlines into calendar events
  const calendarEvents = useMemo(() => {
    console.log('ProjectCalendar: Received events:', events);
    console.log('ProjectCalendar: Events type:', Array.isArray(events) ? 'Array' : typeof events);
    console.log('ProjectCalendar: Events length:', events?.length || 0);
    
    if (!events || events.length === 0) {
      console.log('ProjectCalendar: No events provided or empty array');
      return [];
    }
    
    if (!Array.isArray(events)) {
      console.error('ProjectCalendar: Events is not an array:', events);
      return [];
    }
    
    const validEvents = events
      .filter((project, index) => {
        console.log(`ProjectCalendar: Processing event ${index + 1}:`, {
          id: project.id,
          title: project.title,
          deadline: project.deadline,
          deadlineType: typeof project.deadline,
          hasDeadline: !!project.deadline
        });
        
        if (!project.deadline) {
          console.log(`ProjectCalendar: Project "${project.title || 'Unknown'}" has no deadline`);
          return false;
        }
        
        const deadlineDate = new Date(project.deadline);
        const isValid = !isNaN(deadlineDate.getTime());
        
        if (!isValid) {
          console.log(`ProjectCalendar: Invalid deadline date for project "${project.title || 'Unknown'}":`, {
            original: project.deadline,
            parsed: deadlineDate,
            isValid
          });
          return false;
        }
        
        console.log(`ProjectCalendar: Valid deadline for "${project.title}":`, deadlineDate.toISOString());
        return true;
      })
      .map((project) => {
        const deadlineDate = new Date(project.deadline);
        const event = {
          id: project.id,
          title: project.title,
          start: deadlineDate,
          end: deadlineDate,
          allDay: true,
          resource: {
            projectId: project.id,
            role: project.role,
            description: project.description,
          },
        };
        console.log('ProjectCalendar: Created calendar event:', event);
        return event;
      });
    
    console.log('ProjectCalendar: Valid events created:', validEvents.length, 'out of', events.length);
    console.log('ProjectCalendar: Calendar events:', validEvents);
    return validEvents;
  }, [events]);

  // Event style getter - different colors based on role
  const eventStyleGetter = (event) => {
    const role = event.resource?.role || 'member';
    const color = roleColors[role] || roleColors.member;
    
    return {
      style: {
        backgroundColor: color,
        borderColor: color,
        color: 'white',
        borderRadius: '4px',
        border: 'none',
        padding: '2px 4px',
        fontSize: '0.875rem',
      },
    };
  };

  // Handle event click - navigate to project
  const handleSelectEvent = (event) => {
    if (onEventClick) {
      onEventClick(event.resource.projectId);
    } else {
      navigate(`/project/${event.resource.projectId}`);
    }
  };

  // Custom event component with tooltip
  const EventComponent = ({ event }) => {
    return (
      <div className="flex items-center gap-1">
        <div
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: roleColors[event.resource?.role] || roleColors.member }}
        />
        <span className="truncate font-medium">{event.title}</span>
      </div>
    );
  };

  return (
    <div className="w-full space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: roleColors.owner }} />
          <span className="text-gray-600">Owner Projects</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: roleColors.admin }} />
          <span className="text-gray-600">Admin Projects</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: roleColors.member }} />
          <span className="text-gray-600">Member Projects</span>
        </div>
      </div>
      
      {/* Calendar */}
      <div className="h-[600px] w-full">
        {calendarEvents.length === 0 ? (
          <div className="h-full flex items-center justify-center border border-gray-200 rounded-lg bg-gray-50">
            <div className="text-center text-gray-500">
              <p className="text-lg font-medium">No project deadlines</p>
              <p className="text-sm mt-1">Projects with deadlines will appear here</p>
            </div>
          </div>
        ) : (
          <Calendar
            localizer={localizer}
            events={calendarEvents}
            startAccessor="start"
            endAccessor="end"
            style={{ height: '100%' }}
            eventPropGetter={eventStyleGetter}
            onSelectEvent={handleSelectEvent}
            components={{
              event: EventComponent,
            }}
            views={['month', 'week', 'day', 'agenda']}
            defaultView="month"
            popup
            showMultiDayTimes
            className="bg-white rounded-lg shadow-sm border border-gray-200"
          />
        )}
      </div>
    </div>
  );
}

