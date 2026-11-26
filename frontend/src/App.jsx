import { useState } from 'react'
import {ToastContainer} from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import { GoogleOAuthProvider } from '@react-oauth/google'
 

import GoogleAuthenticationPage from './authentication/authenticationPage';
import AuthenticationProvider from './apis/authProvider';



import DashBoardPage from './dashBoard/dashboardPage';
import SideBarOutLet from './outLets/sideBarOutlet';
import UpdateCompanyDetailsForm from './companyForm/updateCompay';
import ClientsPage from './clients/clientsPage';
import ProjectPage from './projects/projectsPage';
import InvoicePage from './invoices/invoicePage';
import PaymentsPage from './paymentsHist/paymentHistoryRecord';






function App() {


  return (
    <>
    <GoogleOAuthProvider clientId='262580924247-qmhvc6pk9gar8krt0f3ps0h9n4rfeuba.apps.googleusercontent.com' >

      <BrowserRouter>
        <AuthenticationProvider>
            <Routes>
                <Route path='/' element={<GoogleAuthenticationPage/>} />
               
 

                <Route  path='dashboard-me/' element={
                     <SideBarOutLet/>
                } >
                  <Route index element={<DashBoardPage/>} />
                  <Route path='company-manage/' element={<UpdateCompanyDetailsForm/>} />
                  <Route path='clients/' element={<ClientsPage/>} />
                  <Route path='projects/' element={<ProjectPage/>} />
                  <Route path='invoices/' element={<InvoicePage/>} />
                  <Route path='payments/receipts/' element={<PaymentsPage/>} />



            

                </Route>
                
            </Routes>
      
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
      />
          </AuthenticationProvider>

      </BrowserRouter>
    </GoogleOAuthProvider>

     
    </>
  )
}

export default App
