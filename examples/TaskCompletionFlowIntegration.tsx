// Example integration of the rating system components
// This file demonstrates how to coordinate the modal flow in your parent component
// (e.g., TasksScreen.tsx or wherever you manage task modals)

import React, { useState } from 'react';
import PaymentSuccessModal from '../components/PaymentSuccessModal';
import RatingModal from '../components/RatingModal';
import TaskCompletionModal from '../components/TaskCompletionModal';

// Add this to your existing component that manages tasks
export function useTaskCompletionFlow() {
  const [flowState, setFlowState] = useState<{
    stage: 'none' | 'completion' | 'payment' | 'rating';
    task: any | null;
    helperName: string;
  }>({
    stage: 'none',
    task: null,
    helperName: '',
  });

  // Call this after proof is approved in ProofReviewModal
  const startCompletionFlow = (task: any, helperName: string) => {
    setFlowState({
      stage: 'completion',
      task,
      helperName,
    });
  };

  const handlePaymentComplete = () => {
    setFlowState(prev => ({ ...prev, stage: 'payment' }));
  };

  const handleRateHelper = () => {
    setFlowState(prev => ({ ...prev, stage: 'rating' }));
  };

  const handleFlowComplete = () => {
    setFlowState({
      stage: 'none',
      task: null,
      helperName: '',
    });
  };

  const modals = (
    <>
      <TaskCompletionModal
        visible={flowState.stage === 'completion'}
        task={flowState.task}
        onClose={handleFlowComplete}
        onPaymentComplete={handlePaymentComplete}
      />

      <PaymentSuccessModal
        visible={flowState.stage === 'payment'}
        amount={flowState.task?.budget || 0}
        onRateHelper={handleRateHelper}
        onBackHome={handleFlowComplete}
      />

      <RatingModal
        visible={flowState.stage === 'rating'}
        taskId={flowState.task?.id || ''}
        helperId={flowState.task?.applicant_id || ''}
        helperName={flowState.helperName}
        onClose={handleFlowComplete}
        onSubmit={handleFlowComplete}
      />
    </>
  );

  return {
    startCompletionFlow,
    modals,
  };
}

// Example usage in your screen component:
/*
export default function TasksScreen() {
  const { startCompletionFlow, modals } = useTaskCompletionFlow();
  
  // ... your existing state and logic ...

  const handleProofApproved = async (task: Task) => {
    // After proof approval, instead of closing immediately:
    // 1. Update task status to 'completed' in database
    // 2. Fetch helper name
    // 3. Start the completion flow
    
    const helperName = await fetchHelperName(task.applicant_id);
    startCompletionFlow(task, helperName);
  };

  return (
    <View>
      {/* Your existing UI *\/}
      
      {/* Add the modals *\/}
      {modals}
      
      {/* Your existing modals (ProofReviewModal, etc.) *\/}
    </View>
  );
}
*/
