import React from 'react';
import {DefaultTheme, NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import AuthLoadingScreen from './src/screens/AuthLoadingScreen';

const Stack = createNativeStackNavigator();

// Dark background between screens, so transitions never flash white.
const theme = {
  ...DefaultTheme,
  colors: {...DefaultTheme.colors, background: '#0A0A12'},
};

// Screens load on first visit (getComponent), so the camera, PDF and other
// heavy modules don't slow down app start.
function App() {
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator
        initialRouteName="AuthLoadingScreen"
        screenOptions={{headerShown: false}}>
        <Stack.Screen name="AuthLoadingScreen" component={AuthLoadingScreen} />
        <Stack.Screen
          name="Login"
          getComponent={() => require('./src/screens/Login').default}
        />
        <Stack.Screen
          name="GetStart"
          getComponent={() => require('./src/screens/GetStart').default}
          options={{animation: 'fade'}}
        />
        <Stack.Screen
          name="Events"
          getComponent={() => require('./src/screens/Events').default}
        />
        <Stack.Screen
          name="ListTickets"
          getComponent={() => require('./src/screens/ListTickets').default}
        />
        <Stack.Screen
          name="PdfViewer"
          getComponent={() => require('./src/screens/PdfViewer').default}
          options={{headerShown: true}}
        />
        <Stack.Screen
          name="ScanBarcode"
          getComponent={() => require('./src/screens/ScanBarcode').default}
          options={{animation: 'fade'}}
        />
        <Stack.Screen
          name="History"
          getComponent={() => require('./src/screens/History').default}
          options={{animation: 'fade'}}
        />
        <Stack.Screen
          name="TicketView"
          getComponent={() => require('./src/screens/TicketView').default}
        />
        <Stack.Screen
          name="ResetPassword"
          getComponent={() => require('./src/screens/ResetPassword').default}
        />
        <Stack.Screen
          name="SecuritySettings"
          getComponent={() => require('./src/screens/SecuritySettingsScreen').default}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;
