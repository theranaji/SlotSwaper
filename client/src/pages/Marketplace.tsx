import React, { useState, useEffect } from 'react';
import { Event } from '../types';
import { swapsAPI, eventsAPI } from '../services/api';

const Marketplace: React.FC = () => {
  const [availableSlots, setAvailableSlots] = useState<Event[]>([]);
  const [mySwappableSlots, setMySwappableSlots] = useState<Event[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<Event | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchAvailableSlots();
    fetchMySwappableSlots();
  }, []);

  const fetchAvailableSlots = async () => {
    try {
      const response = await swapsAPI.getSwappableSlots();
      setAvailableSlots(response.data);
    } catch (error) {
      console.error('Failed to fetch available slots:', error);
    }
  };

  const fetchMySwappableSlots = async () => {
    try {
      const response = await eventsAPI.getEvents();
      setMySwappableSlots(response.data.filter(event => event.status === 'SWAPPABLE'));
    } catch (error) {
      console.error('Failed to fetch my swappable slots:', error);
    }
  };

  const handleRequestSwap = (slot: Event) => {
    setSelectedSlot(slot);
    setShowModal(true);
  };

  const handleSwapRequest = async (mySlotId: number) => {
    if (!selectedSlot) return;

    try {
      await swapsAPI.requestSwap(mySlotId, selectedSlot.id);
      setShowModal(false);
      setSelectedSlot(null);
      fetchAvailableSlots();
      fetchMySwappableSlots();
      alert('Swap request sent successfully!');
    } catch (error) {
      console.error('Failed to request swap:', error);
      alert('Failed to send swap request');
    }
  };

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString();
  };

  return (
    <div style={{ padding: '2rem' }}>
      <h2>Marketplace - Available Slots</h2>
      
      {availableSlots.length === 0 ? (
        <p>No swappable slots available at the moment.</p>
      ) : (
        <div>
          {availableSlots.map((slot) => (
            <div key={slot.id} style={{ border: '1px solid #ddd', padding: '1rem', marginBottom: '1rem' }}>
              <h4>{slot.title}</h4>
              <p>Owner: {slot.owner_name}</p>
              <p>Start: {formatDateTime(slot.start_time)}</p>
              <p>End: {formatDateTime(slot.end_time)}</p>
              <button onClick={() => handleRequestSwap(slot)}>
                Request Swap
              </button>
            </div>
          ))}
        </div>
      )}

      {showModal && selectedSlot && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '2rem',
            borderRadius: '8px',
            maxWidth: '500px',
            width: '90%'
          }}>
            <h3>Request Swap</h3>
            <p>You want to swap for: <strong>{selectedSlot.title}</strong></p>
            <p>Choose one of your swappable slots to offer:</p>
            
            {mySwappableSlots.length === 0 ? (
              <p>You don't have any swappable slots. Make some of your events swappable first.</p>
            ) : (
              <div>
                {mySwappableSlots.map((slot) => (
                  <div key={slot.id} style={{ border: '1px solid #ddd', padding: '1rem', marginBottom: '1rem' }}>
                    <h5>{slot.title}</h5>
                    <p>Start: {formatDateTime(slot.start_time)}</p>
                    <p>End: {formatDateTime(slot.end_time)}</p>
                    <button onClick={() => handleSwapRequest(slot.id)}>
                      Offer This Slot
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <div style={{ marginTop: '1rem' }}>
              <button onClick={() => setShowModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Marketplace;