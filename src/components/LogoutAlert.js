import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useNavigation} from '@react-navigation/native';
import CustomAlert from './CustomAlert';

const LogoutAlert = ({visible, onClose}) => {
  const navigation = useNavigation();

  const logout = async () => {
    try {
      await AsyncStorage.multiSet([
        ['@token', ''],
        ['@isLoggedIn', '0'],
      ]);
      onClose();
      navigation.reset({index: 0, routes: [{name: 'Login'}]});
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <CustomAlert
      visible={visible}
      title="Logout"
      message="Are you sure you want to logout?"
      onClose={onClose}
      onConfirm={logout}
      showCancel
      confirmText="Logout"
    />
  );
};

export default LogoutAlert;
