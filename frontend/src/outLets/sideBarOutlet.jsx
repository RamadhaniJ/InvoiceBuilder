import {Outlet} from 'react-router-dom'
import SideBar from '../SideBar/sideBarPage'

export default function SideBarOutLet() {

    return(
        <div className='flex' >
            <SideBar/>
            <main className='flex-1' >
                <Outlet/>
            </main>

        </div>
    )
    
}