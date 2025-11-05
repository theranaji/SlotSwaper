import React, { useState, useEffect } from 'react';
import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:5000/api' });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const Requests: React.FC = () => {
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await api.get('/requests');
      setIncomingRequests(response.data.incoming);
      setOutgoingRequests(response.data.outgoing);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    }
  };

  const handleResponse = async (requestId, accepted) => {
    try {
      await api.post(`/swap-response/${requestId}`, { accepted });
      fetchRequests();
      alert(accepted ? 'Swap accepted!' : 'Swap rejected!');
    } catch (error) {
      console.error('Failed to respond to swap:', error);
      alert('Failed to respond to swap request');
    }
  };

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'orange';
      case 'ACCEPTED': return 'green';
      case 'REJECTED': return 'red';
      default: return 'black';
    }
  };

  return (
    <div style={{ padding: '2rem' }}>
      <h2>Swap Requests</h2>
      
      <div style={{ marginBottom: '3rem' }}>
        <h3>Incoming Requests</h3>
        {incomingRequests.length === 0 ? (
          <p>No incoming swap requests.</p>
        ) : (
          incomingRequests.map((request) => (
            <div key={request.id} style={{ border: '1px solid #ddd', padding: '1rem', marginBottom: '1rem' }}>
              <h4>Swap Request from {request.requester_name}</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <h5>They offer:</h5>
                  <p><strong>{request.requester_slot_title}</strong></p>
                  <p>Start: {formatDateTime(request.requester_start)}</p>
                  <p>End: {formatDateTime(request.requester_end)}</p>
                </div>
                <div>
                  <h5>For your:</h5>
                  <p><strong>{request.receiver_slot_title}</strong></p>
                  <p>Start: {formatDateTime(request.receiver_start)}</p>
                  <p>End: {formatDateTime(request.receiver_end)}</p>
                </div>
              </div>
              <p>Status: <span style={{ color: getStatusColor(request.status), fontWeight: 'bold' }}>
                {request.status}
              </span></p>
              
              {request.status === 'PENDING' && (
                <div style={{ marginTop: '1rem' }}>
                  <button 
                    onClick={() => handleResponse(request.id, true)}
                    style={{ marginRight: '1rem', backgroundColor: 'green', color: 'white' }}
                  >
                    Accept
                  </button>
                  <button 
                    onClick={() => handleResponse(request.id, false)}
                    style={{ backgroundColor: 'red', color: 'white' }}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div>
        <h3>Outgoing Requests</h3>
        {outgoingRequests.length === 0 ? (
          <p>No outgoing swap requests.</p>
        ) : (
          outgoingRequests.map((request) => (
            <div key={request.id} style={{ border: '1px solid #ddd', padding: '1rem', marginBottom: '1rem' }}>
              <h4>Swap Request to {request.receiver_name}</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <h5>You offered:</h5>
                  <p><strong>{request.requester_slot_title}</strong></p>
                  <p>Start: {formatDateTime(request.requester_start)}</p>
                  <p>End: {formatDateTime(request.requester_end)}</p>
                </div>
                <div>
                  <h5>For their:</h5>
                  <p><strong>{request.receiver_slot_title}</strong></p>
                  <p>Start: {formatDateTime(request.receiver_start)}</p>
                  <p>End: {formatDateTime(request.receiver_end)}</p>
                </div>
              </div>
              <p>Status: <span style={{ color: getStatusColor(request.status), fontWeight: 'bold' }}>
                {request.status}
              </span></p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Requests;