import React, { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

interface OTPInputProps {
  length?: number;
  onComplete: (code: string) => void;
  value: string;
  onChange: (code: string) => void;
}

export default function OTPInput({ length = 8, onComplete, value, onChange }: OTPInputProps) {
  const inputs = useRef<(TextInput | null)[]>([]);
  const [otp, setOtp] = useState<string[]>(Array(length).fill(''));

  const handleChange = (text: string, index: number) => {
    if (text.length > 1) {
      // Handle paste
      const pastedCode = text.slice(0, length);
      const newOtp = pastedCode.split('');
      while (newOtp.length < length) {
        newOtp.push('');
      }
      setOtp(newOtp);
      const code = newOtp.join('');
      onChange(code);
      if (code.length === length) {
        onComplete(code);
      }
      inputs.current[length - 1]?.focus();
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);
    
    const code = newOtp.join('');
    onChange(code);

    if (text && index < length - 1) {
      inputs.current[index + 1]?.focus();
    }

    if (code.replace(/\s/g, '').length === length) {
      onComplete(code);
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {Array.from({ length }).map((_, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            inputs.current[index] = ref;
          }}
          style={[
            styles.input,
            otp[index] ? styles.inputFilled : styles.inputEmpty,
          ]}
          value={otp[index]}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          keyboardType="number-pad"
          maxLength={1}
          selectTextOnFocus
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 20,
  },
  input: {
    width: 38,
    height: 48,
    borderRadius: 10,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  inputFilled: {
    backgroundColor: '#000',
    color: '#CFF56A',
  },
  inputEmpty: {
    backgroundColor: '#fff',
    color: '#000',
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
});
