import { createBrowserRouter, Navigate } from 'react-router-dom';
import {
  AccountLayout, AuthLayout, ConfirmEmailPage, EditProfilePage, HomePage, HomeRedirect, LoginPage, ProfilePage,
  RegisterPage, RequireSignedIn, RequireSignedOut, ResetPasswordCodePage, ResetPasswordPage, TopBar,
} from '../features/account';
import { LegalDocumentPage } from '../features/legal';
import { AddVehiclePage, EditVehiclePage, SoldCopyPage, VehicleDetailsPage, VehiclesPage } from '../features/vehicles';

export const router = createBrowserRouter([
  { index: true, element: <HomeRedirect /> },
  {
    element: <RequireSignedOut />,
    children: [{
      element: <AuthLayout />,
      children: [
        { path: 'register', element: <RegisterPage /> },
        { path: 'confirm-email', element: <ConfirmEmailPage /> },
        { path: 'login', element: <LoginPage /> },
        { path: 'reset-password', element: <ResetPasswordPage /> },
        { path: 'reset-password/code', element: <ResetPasswordCodePage /> },
      ],
    }],
  },
  {
    element: <RequireSignedIn />,
    children: [{
      path: 'account',
      element: <AccountLayout />,
      children: [
        { index: true, element: <HomePage /> },
        { path: 'profile', element: <ProfilePage /> },
        { path: 'profile/edit', element: <EditProfilePage /> },
      ],
    }, {
      path: 'vehicles',
      element: <AccountLayout />,
      children: [
        { index: true, element: <VehiclesPage /> },
        { path: 'new', element: <AddVehiclePage /> },
        { path: 'sold-copies/:copyId', element: <SoldCopyPage /> },
        { path: ':vehicleId', element: <VehicleDetailsPage /> },
        { path: ':vehicleId/edit', element: <EditVehiclePage /> },
      ],
    }],
  },
  // Public, with or without an account (D-23).
  { path: 'terms', element: <LegalDocumentPage key="terms" kind="terms" topBar={<TopBar />} /> },
  { path: 'privacy', element: <LegalDocumentPage key="privacy" kind="privacy" topBar={<TopBar />} /> },
  { path: '*', element: <Navigate to="/" replace /> },
]);
