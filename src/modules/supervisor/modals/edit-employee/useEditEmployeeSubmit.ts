import { useEffect, useState } from 'react';
import { DelegateWithStatus, supervisorApi } from '../../services/supervisorApi';
import { showBottomAlert } from '../../../../components/modals/common/ActionAlert';
import { AssignedAppsMap, buildEmployeeUpdatePayload, DeliveryPlatformKey } from './helpers';
import { EmployeeDocKind, pickAndUploadEmployeeDoc, pickContactPhoneNumber } from './mediaHelpers';

interface UseEditEmployeeSubmitParams {
  employee: DelegateWithStatus | null;
  onClose: () => void;
  onSuccess: (updatedEmp?: any) => void;
  form: {
    name: string;
    phone: string;
    setPhone: (v: string) => void;
    nationalId: string;
    setNationalId: (v: string) => void;
    employeeNumber: string;
    jobRole: string;
    shift: string;
    vehicleType: string;
    motorcycleNumber: string;
    keyNumber: string;
    applicationType: DeliveryPlatformKey;
    assignedAppsMap: AssignedAppsMap;
    iqamaExpirationDate: string;
    setIqamaExpirationDate: (v: string) => void;
    licenseExpirationDate: string;
    setLicenseExpirationDate: (v: string) => void;
    workStatus: 'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE';
    personalImage: string;
    setPersonalImage: (v: string) => void;
    nationalIdImage: string;
    setNationalIdImage: (v: string) => void;
    drivingLicenseImage: string;
    setDrivingLicenseImage: (v: string) => void;
    showPasswordSection: boolean;
    newPassword: string;
  };
}

export function useEditEmployeeSubmit({ employee, onClose, onSuccess, form }: UseEditEmployeeSubmitParams) {
  const [scanningDoc, setScanningDoc] = useState<'iqama' | 'license' | 'personal' | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setScanningDoc(null);
    setErrorMsg('');
  }, [employee]);

  const handlePickContactPhone = async () => {
    const picked = await pickContactPhoneNumber();
    if (picked) form.setPhone(picked);
  };

  const handlePickDocumentImage = async (kind: EmployeeDocKind, fromCamera: boolean) => {
    try {
      setScanningDoc(kind);
      const result = await pickAndUploadEmployeeDoc(kind, fromCamera);
      if (!result) return;

      if (kind === 'personal') {
        form.setPersonalImage(result.uploadedUrl);
      } else if (kind === 'iqama') {
        form.setNationalIdImage(result.uploadedUrl);
        if (result.iqamaExpirationDate) form.setIqamaExpirationDate(result.iqamaExpirationDate);
        if (result.nationalId && !form.nationalId.trim()) form.setNationalId(result.nationalId);
      } else if (kind === 'license') {
        form.setDrivingLicenseImage(result.uploadedUrl);
        if (result.licenseExpirationDate) form.setLicenseExpirationDate(result.licenseExpirationDate);
      }
    } catch (err: any) {
      showBottomAlert({ type: 'error', title: 'تعذر الرفع', message: err?.message || 'حدث خطأ أثناء رفع الصورة.' });
    } finally {
      setScanningDoc(null);
    }
  };

  const handleSave = async () => {
    if (!employee?.id) return;
    setErrorMsg('');

    if (!form.name.trim()) {
      setErrorMsg('يرجى إدخال اسم الموظف');
      showBottomAlert({ type: 'warning', title: 'بيانات ناقصة', message: 'يرجى إدخال اسم الموظف قبل الحفظ.' });
      return;
    }
    if (!form.nationalId.trim()) {
      setErrorMsg('يرجى إدخال رقم الهوية أو الإقامة');
      showBottomAlert({ type: 'warning', title: 'بيانات ناقصة', message: 'يرجى إدخال رقم الهوية أو الإقامة.' });
      return;
    }
    if (form.showPasswordSection && form.newPassword.trim() && form.newPassword.trim().length < 4) {
      showBottomAlert({ type: 'warning', title: 'تنبيه كلمة المرور', message: 'كلمة المرور الجديدة يجب ألا تقل عن 4 خانات.' });
      return;
    }

    try {
      setSaving(true);
      const payload = buildEmployeeUpdatePayload({
        name: form.name,
        phone: form.phone,
        nationalId: form.nationalId,
        employeeNumber: form.employeeNumber,
        jobRole: form.jobRole,
        shift: form.shift,
        vehicleType: form.vehicleType,
        motorcycleNumber: form.motorcycleNumber,
        keyNumber: form.keyNumber,
        applicationType: form.applicationType,
        assignedAppsMap: form.assignedAppsMap,
        iqamaExpirationDate: form.iqamaExpirationDate,
        licenseExpirationDate: form.licenseExpirationDate,
        workStatus: form.workStatus,
        personalImage: form.personalImage,
        nationalIdImage: form.nationalIdImage,
        drivingLicenseImage: form.drivingLicenseImage,
      });

      const res = await supervisorApi.updateEmployee(employee.id, payload);
      onSuccess(res?.data || { ...employee, ...payload });
      onClose();
      setTimeout(() => {
        showBottomAlert({
          type: 'success',
          title: 'تم الحفظ بنجاح',
          message: `تم تحديث بيانات الموظف (${form.name.trim()}) بنجاح.`,
        });
      }, 150);
    } catch (err: any) {
      const msg = err?.message || 'حدث خطأ أثناء حفظ التعديلات';
      setErrorMsg(msg);
      showBottomAlert({ type: 'error', title: 'فشل الحفظ', message: msg });
    } finally {
      setSaving(false);
    }
  };

  return { scanningDoc, saving, errorMsg, handlePickContactPhone, handlePickDocumentImage, handleSave };
}
