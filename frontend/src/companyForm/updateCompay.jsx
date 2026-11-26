// import api from "../apis/apisPage";
// import { useEffect, useRef, useState } from "react";
// import {Edit2, Mail, Trash2} from 'lucide-react'

// import GlobalLoader from "../components/loader";
// import { toast } from "react-toastify";

// export default function UpdateCompanyDetailsForm() {
    
//     const MAX_LOGO_BYTES = 5 * 1024 * 1024;
//     const NOT_COMPANY_EMAIL = [
//         "@gmail.com", "@yahoo.com", "@outlook.com"
//     ]
     
//     const fieldBase =
//       "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-neutral-50";
    
//     const fieldClass = (hasError) =>
//       `${fieldBase} ${
//         hasError
//           ? "border-red-400 focus:border-red-500"
//           : "border-neutral-200 focus:border-red-400"
//       }`;
    
//     function Field({ label, required, error, hint, children, className = "" }) {
//       return (
//         <div className={className}>
//           <label className="mb-1.5 block text-sm font-medium text-neutral-700">
//             {label}
//             {required && <span className="ml-0.5 text-red-600">*</span>}
//           </label>
//           {children}
//           {error ? (
//             <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
//           ) : hint ? (
//             <p className="mt-1.5 text-xs text-neutral-400">{hint}</p>
//           ) : null}
//         </div>
//       );
//     }

//     const [companyData, setCompanyData] = useState([]);
//     const [paymentWays, setPaymentWays] = useState([]);
//     const [loading, setLoading] = useState(false);

//     const [showAddPaymentWay, setShowAddPaymentWay] = useState(false);

//     const initFetchCompanyData = async() => {
//        setLoading(true);
//        try {
//         const [companyResp, paymentResp] = await Promise.all([
//                         api.get("users/update/company-data/"),
//                         api.get("users/create/payment-ways/"),
//                     ])
//                     setCompanyData(companyResp.data);
//                     setPaymentWays(paymentResp.data);
//          }catch(error){
//             const errorMsg = error.response?.data?.detail || "Something went wrong while fetching Data, try again";
//             toast.error(errorMsg);
//          }finally{
//             setLoading(false);
//          }
//     }

//     useEffect(()=>{
//         initFetchCompanyData();
//     },[])
    


//       const [companyName, setCompanyName] = useState(companyData.company_name ||"");
//       const [companyAddress, setCompanyAddress] = useState(companyData.company_address || "");
//       const [companyPhone, setCompanyPhone] = useState(companyData.company_phone || "");
//       const [companyEmail, setCompanyEmail] = useState( companyData.company_email || "");
//       const [companyWebsite, setCompanyWebsite] = useState(companyData.company_website || "");
//       const [companyTin, setCompanyTin] = useState(companyData.company_tin_number || "");
//       const [logoFile, setLogoFile] = useState(null);
//       const [logoPreview, setLogoPreview] = useState(companyData.company_logo);
//       const [errors, setErrors] = useState({});
//       const [isSubmitting, setIsSubmitting] = useState(false);
//       const fileInputRef = useRef(null);

//       // payment ways?.
//       const [paymentNetwork, setPaymentNetwork] = useState("");
//       const [accountName, setAccountName] = useState("");
//       const [accountNumber, setAccountNumber] = useState("");
    
//       const update = (key) => (e) => {
//         const value = e.target.value;
//         setForm((f) => ({ ...f, [key]: value }));
//         setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
//       };
    
//       const resetForm = () => {
//         setForm({
//           companyName: "",
//           companyAddress: "",
//           companyPhone: "",
//           companyEmail: "",
//           companyWebsite: "",
//           companyTin: "",
//         });
//         setLogoFile(null);
//         if (logoPreview) URL.revokeObjectURL(logoPreview);
//         setLogoPreview(null);
//         setErrors({});
//         if (fileInputRef.current) fileInputRef.current.value = "";
//       };
    
//       // Escape key + body scroll lock while open
//       useEffect(() => {
//         if (!isOpen) return;
//         const onKey = (e) => {
//           if (e.key === "Escape" && !isSubmitting) onClose?.();
//         };
//         document.addEventListener("keydown", onKey);
//         const prevOverflow = document.body.style.overflow;
//         document.body.style.overflow = "hidden";
//         return () => {
//           document.removeEventListener("keydown", onKey);
//           document.body.style.overflow = prevOverflow;
//         };
//       }, [isOpen, isSubmitting, onClose]);
    
//       // Revoke object URLs when preview changes / unmounts
//       useEffect(() => {
//         return () => {
//           if (logoPreview) URL.revokeObjectURL(logoPreview);
//         };
//       }, [logoPreview]);
    
//       if (!isOpen) return null;
    
//       const handleLogoChange = (file) => {
//         if (!file) return;
//         if (!file.type.startsWith("image/")) {
//           toast.error("Please choose an image file (PNG, JPG, or SVG).");
//           return;
//         }
//         if (file.content_type not in ("image/png", "image/jpeg", "image/webp") ){
//             toast.error("Only  webp, png, jpeg. Are allowed");
//             return;
//         }
//         if (file.size > MAX_LOGO_BYTES) {
//           toast.error("Logo must be 2MB or smaller.");
//           return;
//         }
//         setLogoFile(file);
//         if (logoPreview) URL.revokeObjectURL(logoPreview);
//         setLogoPreview(URL.createObjectURL(file));
//       };
    
//       const removeLogo = () => {
//         setLogoFile(null);
//         if (logoPreview) URL.revokeObjectURL(logoPreview);
//         setLogoPreview(null);
//         if (fileInputRef.current) fileInputRef.current.value = "";
//       };
    
//       const validate = () => {
//         const next = {};
//         if (!companyName.trim()) next.companyName = "Company name is required.";
//         if (!companyPhone.trim()) next.companyPhone = "Phone number is required.";
//         if (!companyEmail.trim()) {
//           next.company_email = "Email is required.";
//         } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(companyEmail.trim())) {
//           next.company_email = "Enter a valid email address.";

//         }else if (companyEmail in NOT_COMPANY_EMAIL){
//             next.company_email = "Enter a valid company email address";
//         }
//         if (companyWebsite.trim() && /\s/.test(companyWebsite.trim())) {
//           next.company_website = "Website cannot contain spaces.";
//         }
//         setErrors(next);
//         return Object.keys(next).length === 0;
//       };
    
//       const normalizeUrl = (raw) => { 
//         let url = raw.trim();
//         if (!url) return "";
    
//         url = url.replace(/^https?:\/\//i, "");
    
//         if (!/^www\./i.test(url)){
//           url = `www.${url}`;
//         }
//         return url;
    
//       };
    
//       const handleSubmit = async (e) => {
//         e.preventDefault();
//         if (isSubmitting) return;
//         if (!validate()) {
//           toast.error("Please fix the highlighted fields.");
//           return;
//         }
    
//         setIsSubmitting(true);
//         try {
//           const formData = new FormData();
//           formData.append("company_name", companyName.trim());
//           formData.append("company_address", companyAddress.trim());
//           formData.append("company_phone", companyPhone.trim());
//           formData.append("company_email", companyEmail.trim());
//           formData.append("company_website", normalizeUrl(companyWebsite));
//           formData.append("company_tin_number", companyTin.trim());
//           if (logoFile) formData.append("company_logo", logoFile);
    
//           // NOTE: do NOT manually set Content-Type — axios picks the boundary for you.
//           const { data } = await api.patch("users/update/company-data/", formData);
    
//           toast.success(data?.message || "Company updated successfully.");
//           resetForm();
//         } catch (error) {
//           const payload = error?.response?.data;
    
//           if (payload && typeof payload === "object") {
//             const messages = [];
//             Object.entries(payload).forEach(([key, value])=>{
//               const list = Array.isArray(value) ? value : [value];
    
//               list.forEach((msg)=>{
//                 if (['detail','message', 'non_field_errors'].includes(key)){
//                   messages.push(String(msg));
//                 } else{
//                   const formatKey = key.replace(/_/g, " ");
//                   messages.push(`${formatKey} ${msg}`);
//                 }
//               });
//             });
    
//             if (messages.length > 0){
//               messages.forEach((m)=> toast.error(m));
//             }else{
//               toast.error("Something went wrong, Try again later");
//             }
            
//            } else if (payload && typeof payload === "string"){
//              toast.error(payload)
//            }else {
//             toast.error( error?.message || "Network error. Please try again.");
//           } 
//         } finally {
//           setIsSubmitting(false);
//         }
//       };

//       const handleAddPaymentWay = (e, isEditing)=> {
//         let resp = null;
//         if (isEditing){
//              resp = await api.patch(`users/update/payment-ways/${id}/`, payload)

//         }
//             resp = await api.post("users/create/payment-ways/", payload)
//           }
    
//           const handleDeleteWay = async(id)=>{
//             try{
//                 const resp = await api.delete(`users/update/payment-ways/${id}/`)
//             }
//           }
    
//       return (
//         <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
//           {/* Backdrop */}

//           {/* Panel */}
//           <div
//             role="dialog"
//             aria-modal="true"
//             aria-labelledby="add-company-title"
//             className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl"
//           >
//             {/* Header */}
//             <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
//               <div className="flex items-start gap-3">
//                 <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
//                   <svg
//                     viewBox="0 0 24 24"
//                     fill="none"
//                     stroke="currentColor"
//                     strokeWidth="1.8"
//                     strokeLinecap="round"
//                     strokeLinejoin="round"
//                     className="h-5 w-5"
//                     aria-hidden="true"
//                   >
//                     <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01" />
//                   </svg>
//                 </span>
//                 <div>
//                   <h2
//                     id="add-company-title"
//                     className="text-lg font-bold tracking-tight text-neutral-900"
//                   >
//                     Update Your company Information
//                   </h2>
//                   <p className="mt-0.5 text-sm text-neutral-500">
//                     Last Updated {new Date(companyData.updated_at).toLocaleString()}
//                   </p>
//                 </div>
//               </div>
//             </div>
    
//             {/* Form */}
//             <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
//               <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
//                 {/* Logo */}
//                 <section>
//                   <p className="mb-2 block text-sm font-medium text-neutral-700">
//                     Company logo
//                   </p>
//                   <div className="flex items-center gap-4">
//                     <button
//                       type="button"
//                       onClick={() => fileInputRef.current?.click()}
//                       className="group relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-neutral-300 bg-neutral-50 transition hover:border-red-400 hover:bg-red-50/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//                     >
//                       {logoPreview ? (
//                         <img
//                           src={logoPreview}
//                           alt="Company logo preview"
//                           className="h-full w-full object-cover"
//                         />
//                       ) : (
//                         <svg
//                           viewBox="0 0 24 24"
//                           fill="none"
//                           stroke="currentColor"
//                           strokeWidth="1.6"
//                           strokeLinecap="round"
//                           strokeLinejoin="round"
//                           className="h-6 w-6 text-neutral-400 transition group-hover:text-red-500"
//                           aria-hidden="true"
//                         >
//                           <path d="M21 15V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h16" />
//                           <circle cx="9" cy="9" r="2" />
//                           <path d="m3 17 5-5 5 5" />
//                           <path d="M17 13v6M14 16h6" />
//                         </svg>
//                       )}
//                     </button>
    
//                     <div className="min-w-0">
//                       <button
//                         type="button"
//                         onClick={() => fileInputRef.current?.click()}
//                         className="text-sm font-semibold text-red-600 transition hover:text-red-700"
//                       >
//                         {logoPreview ? "Replace logo" : "Upload logo"}
//                       </button>
//                       <p className="mt-1 text-xs text-neutral-500">
//                         PNG, JPG, or SVG. Max 2MB.
//                       </p>
//                       {logoPreview && (
//                         <button
//                           type="button"
//                           onClick={removeLogo}
//                           className="mt-1 text-xs font-medium text-neutral-500 underline-offset-2 transition hover:text-red-600 hover:underline"
//                         >
//                           Remove
//                         </button>
//                       )}
//                     </div>
//                   </div>
//                   <input
//                     ref={fileInputRef}
//                     type="file"
//                     accept="image/*"
//                     className="hidden"
//                     onChange={(e) => handleLogoChange(e.target.files?.[0])}
//                   />
//                 </section>
    
//                 {/* Fields */}
//                 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//                   <Field
//                     label="Company name"
//                     required
//                     error={errors.company_name}
//                     className="sm:col-span-2"
//                   >
//                     <input
//                       value={form.company_name}
//                       onChange={update("company_name")}
//                       placeholder="Sarafu Corp Ltd"
//                       className={fieldClass(errors.company_name)}
//                     />
//                   </Field>
    
//                   <Field label="Phone" required error={errors.company_phone}>
//                     <input
//                       type="tel"
//                       value={form.company_phone}
//                       onChange={update("company_phone")}
//                       placeholder="+255 700 000 000"
//                       className={fieldClass(errors.company_phone)}
//                     />
//                   </Field>
    
//                   <Field label="Email" required error={errors.company_email}>
//                     <input
//                       type="email"
//                       value={form.company_email}
//                       onChange={update("company_email")}
//                       placeholder="billing@acme.com"
//                       className={fieldClass(errors.company_email)}
//                     />
//                   </Field>
    
//                   <Field label="TIN number" error={errors.company_tin}>
//                     <input
//                       value={form.company_tin}
//                       onChange={update("company_tin")}
//                       placeholder="123-456-789"
//                       className={fieldClass(errors.company_tin)}
//                     />
//                   </Field>
    
//                   <Field
//                     label="Website"
//                     error={errors.company_website}
//                     hint="We'll add https:// for you."
//                   >
//                     <input
//                       value={form.company_website}
//                       onChange={update("company_website")}
//                       placeholder="acme.com"
//                       className={fieldClass(errors.company_website)}
//                     />
//                   </Field>
    
//                   <Field
//                     label="Address"
//                     error={errors.company_address}
//                     className="sm:col-span-2"
//                   >
//                     <textarea
//                       rows={3}
//                       value={form.company_address}
//                       onChange={update("company_address")}
//                       placeholder="Street, City, Country"
//                       className={`${fieldClass(errors.company_address)} resize-none`}
//                     />
//                   </Field>
//                 </div>
//               </div>

//               // Horizonal list of payment ways?. 
//               <div className="flex items-center space-x-4 overflow-x-scroll">
//                 {paymentWays.length === 0 ? (
//                     <div>
//                         <button
//                         onClick={setShowAddPaymentWay(true)}
//                         >Add Payment ways</button>
//                     </div>
//                 ): (
//                     <div>
//                         {paymentWays.map((way)=>(
//                             <div key={way.id} >
//                                 <div  className="flex items-center" >
//                                     <button
//                                      onClick={handleEditWay(way)}
//                                     title="Edit"
//                                     ><Edit2/></button>
//                                     <button
//                                     title="Delete"
//                                     onClick={handleDelete(way)}
//                                     ><Trash2/></button>
//                                     <h1 className="block" >
//                                         <span>Network </span>
//                                         {way.payment_network}
//                                     </h1> <span>{ new Date(way.created_at).toLocaleString()}</span>
//                                     <h2 className="block" >
//                                         <span>Account Name</span>
//                                           {way.account_name}
//                                     </h2>
//                                     <h2 className="block" >
//                                         <span>Account Number</span>
//                                           {way.account_number}
//                                     </h2>

//                                 </div>


//                             </div>
//                         ))}
//                         <button onClick={setShowAddPaymentWay(true)} >Add Another Paymeny Way</button>
//                     </div>
//                 )}
//               </div>
    
//               {/* Footer */}
//               <div className="flex items-center justify-end gap-3 border-t border-neutral-100 bg-neutral-50/70 px-6 py-4">
//                 <button
//                   type="submit"
//                   disabled={isSubmitting}
//                   className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
//                 >
//                   {isSubmitting ? (
//                     <>
//                       <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
//                       Saving…
//                     </>
//                   ) : (
//                     "Save Now"
//                   )}
//                 </button>
//               </div>
//             </form>
//           </div>
//           {showAddPaymentWay && (
//             <div>
//                 <form onSubmit={handleAddPaymentWay}>
//                     <div  >
//                         <label htmlFor="">Payment Network</label>
//                         <input type="text" placeholder="NMB, MIX BY YASS, M-PESA" />
                       
//                        <label htmlFor="">Account Name</label>
//                         <input type="text" placeholder="Red chapter " />

//                         <label htmlFor="">Account Number</label>
//                         <input type="text" placeholder="J/A8892BUW" />

//                         <button onClick={
//                             // show another form with 'Account Number', 'Account Name', 'Payment Network' Fields
//                             } >
//                             Add Another Payment Way
//                         </button>

//                     </div>

//                     <div>
//                         <button>
//                             Close 
//                         </button>
//                          <button>
//                             Save 
//                         </button>
//                     </div>
//                 </form>
//             </div>
//           )}
//           {showDeletePopup && (
//             <div>
//                 <h1>Are you sure You want Delete</h1>
//                   <span>{way.payment_network} | {way.account_name}</span>
//                    <span>Coul not be undone</span>
//                    <div>
//                     <button>Cancel</button>
//                     <button onClick={handleDeleteWay(way.id)} >Yes, Im sure</button>
//                    </div>
//             </div>
//           )}
//         </div>
//       );
//     }
    
// }





// components/UpdateCompanyDetailsForm.jsx
import api from "../apis/apisPage";
import { useEffect, useRef, useState } from "react";
import { Edit2, Trash2, Plus, X, Loader2 } from "lucide-react";
import { toast } from "react-toastify";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const FREE_EMAIL_DOMAINS = ["@gmail.com", "@yahoo.com", "@outlook.com", "@hotmail.com"];

const FIELD_BASE =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-neutral-50";

const fieldClass = (hasError) =>
  `${FIELD_BASE} ${
    hasError
      ? "border-red-400 focus:border-red-500"
      : "border-neutral-200 focus:border-red-400"
  }`;

function Field({ label, required, error, hint, children, className = "" }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-neutral-700">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-neutral-400">{hint}</p>
      ) : null}
    </div>
  );
}

const EMPTY_FORM = {
  company_name: "",
  company_address: "",
  company_phone: "",
  company_email: "",
  company_website: "",
  company_tin_number: "",
};

const EMPTY_WAY = {
  payment_network: "",
  account_name: "",
  account_number: "",
};

export default function UpdateCompanyDetailsForm() {
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [company, setCompany] = useState(null);
  const [paymentWays, setPaymentWays] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  // Payment way sub-modal
  const [wayModalOpen, setWayModalOpen] = useState(false);
  const [editingWay, setEditingWay] = useState(null);
  const [wayForm, setWayForm] = useState(EMPTY_WAY);
  const [wayErrors, setWayErrors] = useState({});
  const [waySubmitting, setWaySubmitting] = useState(false);

  // Delete confirm modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingWay, setDeletingWay] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const fileInputRef = useRef(null);

  // ── Fetch company + payment ways ─────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [companyResp, waysResp] = await Promise.all([
          api.get("users/update/company-data/"),
          api.get("users/create/payment-ways/"),
        ]);
        if (cancelled) return;
        const c = companyResp.data || {};
        setCompany(c);
        setPaymentWays(waysResp.data || []);
        setForm({
          company_name: c.company_name || "",
          company_address: c.company_address || "",
          company_phone: c.company_phone || "",
          company_email: c.company_email || "",
          company_website: c.company_website || "",
          company_tin_number: c.company_tin_number || "",
        });
        setLogoPreview(c.company_logo || null);
      } catch (error) {
        if (cancelled) return;
        const msg =
          error.response?.data?.detail || "Could not load company data.";
        toast.error(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Cleanup logo preview URL
  useEffect(() => {
    return () => {
      if (logoFile && logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview, logoFile]);

  // ── Form handlers ────────────────────────────────────────────
  const updateField = (key) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const handleLogoChange = (file) => {
    if (!file) return;
    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      toast.error("Only PNG, JPEG, or WEBP images are allowed.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Logo must be 5MB or smaller.");
      return;
    }
    if (logoFile && logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const normalizeUrl = (raw) => {
    let url = raw.trim();
    if (!url) return "";
    url = url.replace(/^https?:\/\//i, "");
    if (!/^www\./i.test(url)) url = `www.${url}`;
    return url;
  };

  const validate = () => {
    const next = {};
    if (!form.company_name.trim()) next.company_name = "Company name is required.";
    if (!form.company_phone.trim()) next.company_phone = "Phone number is required.";
    if (!form.company_email.trim()) {
      next.company_email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.company_email.trim())) {
      next.company_email = "Enter a valid email address.";
    } else if (
      FREE_EMAIL_DOMAINS.some((d) =>
        form.company_email.toLowerCase().endsWith(d)
      )
    ) {
      next.company_email = "Please use your company email, not a personal one.";
    }
    if (form.company_website.trim() && /\s/.test(form.company_website.trim())) {
      next.company_website = "Website cannot contain spaces.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("company_name", form.company_name.trim());
      formData.append("company_address", form.company_address.trim());
      formData.append("company_phone", form.company_phone.trim());
      formData.append("company_email", form.company_email.trim());
      formData.append("company_website", normalizeUrl(form.company_website));
      formData.append("company_tin_number", form.company_tin_number.trim());
      if (logoFile) formData.append("company_logo", logoFile);

      const { data } = await api.patch("users/update/company-data/", formData);
      toast.success("Company updated successfully.");
      setCompany(data);
      setLogoFile(null);
    } catch (error) {
      const payload = error?.response?.data;
      if (payload && typeof payload === "object") {
        Object.entries(payload).forEach(([key, value]) => {
          const list = Array.isArray(value) ? value : [value];
          list.forEach((msg) => {
            const formatted = ["detail", "message", "non_field_errors"].includes(key)
              ? String(msg)
              : `${key.replace(/_/g, " ")} ${msg}`;
            toast.error(formatted);
          });
        });
      } else if (typeof payload === "string") {
        toast.error(payload);
      } else {
        toast.error(error?.message || "Something went wrong.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Payment way CRUD ─────────────────────────────────────────
  const refreshWays = async () => {
    const resp = await api.get("users/create/payment-ways/");
    setPaymentWays(resp.data || []);
  };

  const openAddWay = () => {
    setEditingWay(null);
    setWayForm(EMPTY_WAY);
    setWayErrors({});
    setWayModalOpen(true);
  };

  const openEditWay = (way) => {
    setEditingWay(way);
    setWayForm({
      payment_network: way.payment_network || "",
      account_name: way.account_name || "",
      account_number: way.account_number || "",
    });
    setWayErrors({});
    setWayModalOpen(true);
  };

  const validateWay = () => {
    const next = {};
    if (!wayForm.payment_network.trim())
      next.payment_network = "Payment network is required.";
    if (!wayForm.account_name.trim())
      next.account_name = "Account name is required.";
    if (!wayForm.account_number.trim())
      next.account_number = "Account number is required.";
    setWayErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitWay = async (e) => {
    e.preventDefault();
    if (waySubmitting) return;
    if (!validateWay()) return;
    setWaySubmitting(true);
    try {
      if (editingWay) {
        await api.patch(`users/update/payment-ways/${editingWay.id}/`, wayForm);
        toast.success("Payment method updated.");
      } else {
        await api.post("users/create/payment-ways/", wayForm);
        toast.success("Payment method added.");
      }
      setWayModalOpen(false);
      await refreshWays();
    } catch (error) {
      const payload = error?.response?.data;
      if (payload && typeof payload === "object") {
        Object.entries(payload).forEach(([key, value]) => {
          const list = Array.isArray(value) ? value : [value];
          list.forEach((m) =>
            toast.error(`${key.replace(/_/g, " ")} ${m}`)
          );
        });
      } else {
        toast.error("Could not save payment method.");
      }
    } finally {
      setWaySubmitting(false);
    }
  };

  const openDeleteWay = (way) => {
    setDeletingWay(way);
    setDeleteModalOpen(true);
  };

  const confirmDeleteWay = async () => {
    if (!deletingWay || deleteSubmitting) return;
    setDeleteSubmitting(true);
    try {
      await api.delete(`users/update/payment-ways/${deletingWay.id}/`);
      toast.success("Payment method deleted.");
      setDeleteModalOpen(false);
      setDeletingWay(null);
      await refreshWays();
    } catch {
      toast.error("Could not delete payment method.");
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // ── Loading state ────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="flex flex-col items-center gap-3 text-neutral-500">
          <Loader2 className="h-8 w-8 animate-spin text-red-600" />
          <p className="text-sm">Loading company data…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 py-10">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            Company Profile
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {company?.updated_at
              ? `Last updated ${new Date(company.updated_at).toLocaleString()}`
              : "Set up your company information."}
          </p>
        </div>

        <div className="space-y-6">
          {/* ── Company Info Card ───────────────────────────── */}
          <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="border-b border-neutral-100 px-6 py-5">
              <h2 className="text-lg font-semibold text-neutral-900">
                Company Information
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                These details appear on your invoices and receipts.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-6">
              {/* Logo */}
              <section className="mb-6">
                <p className="mb-2 block text-sm font-medium text-neutral-700">
                  Company logo <span className="ml-0.5 text-red-600">*</span>
                </p>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="group relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-neutral-300 bg-neutral-50 transition hover:border-red-400 hover:bg-red-50/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="Company logo"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-6 w-6 text-neutral-400 transition group-hover:text-red-500"
                      >
                        <path d="M21 15V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h16" />
                        <circle cx="9" cy="9" r="2" />
                        <path d="m3 17 5-5 5 5" />
                        <path d="M17 13v6M14 16h6" />
                      </svg>
                    )}
                  </button>
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-sm font-semibold text-red-600 transition hover:text-red-700"
                    >
                      {logoPreview ? "Replace logo" : "Upload logo"}
                    </button>
                    <p className="mt-1 text-xs text-neutral-500">
                      PNG, JPG, or WEBP. Max 5MB.
                    </p>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleLogoChange(e.target.files?.[0])}
                />
              </section>

              {/* Fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="Company name"
                  required
                  error={errors.company_name}
                  className="sm:col-span-2"
                >
                  <input
                    value={form.company_name}
                    onChange={updateField("company_name")}
                    placeholder="Sarafu Corp Ltd"
                    className={fieldClass(errors.company_name)}
                  />
                </Field>

                <Field label="Phone" required error={errors.company_phone}>
                  <input
                    type="tel"
                    value={form.company_phone}
                    onChange={updateField("company_phone")}
                    placeholder="+255 700 000 000"
                    className={fieldClass(errors.company_phone)}
                  />
                </Field>

                <Field label="Email" required error={errors.company_email}>
                  <input
                    type="email"
                    value={form.company_email}
                    onChange={updateField("company_email")}
                    placeholder="billing@acme.com"
                    className={fieldClass(errors.company_email)}
                  />
                </Field>

                <Field label="TIN number" error={errors.company_tin_number}>
                  <input
                    value={form.company_tin_number}
                    onChange={updateField("company_tin_number")}
                    placeholder="123-456-789"
                    className={fieldClass(errors.company_tin_number)}
                  />
                </Field>

                <Field
                  label="Website"
                  error={errors.company_website}
                  hint="We'll add www. for you."
                >
                  <input
                    value={form.company_website}
                    onChange={updateField("company_website")}
                    placeholder="acme.com"
                    className={fieldClass(errors.company_website)}
                  />
                </Field>

                <Field
                  label="Address"
                  required
                  error={errors.company_address}
                  className="sm:col-span-2"
                >
                  <textarea
                    rows={3}
                    value={form.company_address}
                    onChange={updateField("company_address")}
                    placeholder="Street, City, Country"
                    className={`${fieldClass(errors.company_address)} resize-none`}
                  />
                </Field>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-neutral-100 pt-5">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    "Save changes"
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* ── Payment Methods Card ────────────────────────── */}
          <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-neutral-900">
                  Payment Methods
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Where your customers can send payments.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddWay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>

            <div className="px-6 py-5">
              {paymentWays.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 px-6 py-10 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-6 w-6"
                    >
                      <rect x="2" y="6" width="20" height="12" rx="2" />
                      <path d="M2 10h20" />
                    </svg>
                  </div>
                  <p className="mt-3 text-sm font-medium text-neutral-900">
                    No payment methods yet
                  </p>
                  <p className="mt-1 text-sm text-neutral-500">
                    Add your first one so clients know where to pay.
                  </p>
                  <button
                    type="button"
                    onClick={openAddWay}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700"
                  >
                    <Plus className="h-4 w-4" />
                    Add payment method
                  </button>
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {paymentWays.map((way) => (
                    <li
                      key={way.id}
                      className="group relative rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-red-200 hover:bg-red-50/30"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-neutral-900">
                            {way.payment_network}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-neutral-500">
                            {way.account_name}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditWay(way)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                            aria-label={`Edit ${way.payment_network}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteWay(way)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                            aria-label={`Delete ${way.payment_network}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3 text-xs">
                        <span className="font-mono text-neutral-700">
                          {way.account_number}
                        </span>
                        <span className="text-neutral-400">
                          {new Date(way.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* ── Payment Way Modal ─────────────────────────────── */}
      {wayModalOpen && (
        <PaymentWayModal
          editing={!!editingWay}
          form={wayForm}
          errors={wayErrors}
          submitting={waySubmitting}
          onChange={(key) => (e) => {
            setWayForm((prev) => ({ ...prev, [key]: e.target.value }));
            setWayErrors((prev) =>
              prev[key] ? { ...prev, [key]: undefined } : prev
            );
          }}
          onClose={() => !waySubmitting && setWayModalOpen(false)}
          onSubmit={submitWay}
        />
      )}

      {/* ── Delete Modal ───────────────────────────────────── */}
      {deleteModalOpen && deletingWay && (
        <DeleteConfirmModal
          way={deletingWay}
          submitting={deleteSubmitting}
          onCancel={() => !deleteSubmitting && setDeleteModalOpen(false)}
          onConfirm={confirmDeleteWay}
        />
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Sub-components
   ══════════════════════════════════════════════════════════════ */

function PaymentWayModal({
  editing,
  form,
  errors,
  submitting,
  onChange,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-neutral-900">
              {editing ? "Edit payment method" : "Add payment method"}
            </h3>
            <p className="mt-1 text-sm text-neutral-500">
              Details your customers will use to pay you.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="px-6 py-5">
          <div className="space-y-4">
            <Field
              label="Payment network"
              required
              error={errors.payment_network}
              hint="e.g. M-PESA, Tigo Pesa, CRDB Bank"
            >
              <input
                value={form.payment_network}
                onChange={onChange("payment_network")}
                placeholder="M-PESA"
                className={fieldClass(errors.payment_network)}
              />
            </Field>
            <Field label="Account name" required error={errors.account_name}>
              <input
                value={form.account_name}
                onChange={onChange("account_name")}
                placeholder="Sarafu Corp Ltd"
                className={fieldClass(errors.account_name)}
              />
            </Field>
            <Field label="Account number" required error={errors.account_number}>
              <input
                value={form.account_number}
                onChange={onChange("account_number")}
                placeholder="0755 000 000"
                className={fieldClass(errors.account_number)}
              />
            </Field>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-neutral-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : editing ? (
                "Save changes"
              ) : (
                "Add method"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ way, submitting, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
        onClick={onCancel}
      />
      <div className="relative w-full max-w-sm overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
        <div className="px-6 pb-2 pt-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Trash2 className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-center text-lg font-bold text-neutral-900">
            Delete payment method?
          </h3>
          <p className="mt-1 text-center text-sm text-neutral-500">
            <span className="font-semibold text-neutral-700">
              {way.payment_network}
            </span>{" "}
            — {way.account_name}
            <br />
            This action cannot be undone.
          </p>
        </div>
        <div className="flex items-center gap-3 px-6 pb-6 pt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting…
              </>
            ) : (
              "Yes, delete"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}