import { createContext, useContext, useState } from 'react';

// Holds the *currently live* meeting only — completed meetings are fetched
// from the API where needed, not kept in global state.
const MeetingContext = createContext(null);

export function MeetingProvider({ children }) {
  const [liveMeeting, setLiveMeeting] = useState(null);
  return (
    <MeetingContext.Provider value={{ liveMeeting, setLiveMeeting }}>
      {children}
    </MeetingContext.Provider>
  );
}

export const useMeeting = () => useContext(MeetingContext);
