import { useState, useEffect } from 'react';
import { Keyboard, KeyboardEvent, Platform, Dimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { EmployeeProfile } from '../../../../types/delegate';
import { apiRequest } from '../../../../services/api';
import { API_BASE_URL, getStoredToken, loadStoredToken } from '../../../../services/api/tokenAndBranchState';
import {
  COMPLAINT_PROBLEM_OPTIONS,
  COMPLAINTS_COPY,
  ComplaintAttachment,
  ComplaintProblemKey,
} from './complaintTypes';

export interface LocalAttachment {
  uri: string;
  type: 'image' | 'video';
}

type ComplaintsCopyType = (typeof COMPLAINTS_COPY)['ar'];

async function uploadTicketAttachment(item: LocalAttachment): Promise<ComplaintAttachment> {
  const token = getStoredToken() || (await loadStoredToken());
  const uploadUrl = `${API_BASE_URL}/tickets/upload-attachment`;

  if (Platform.OS !== 'web' && typeof FileSystem.uploadAsync === 'function') {
    const res = await FileSystem.uploadAsync(uploadUrl, item.uri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: 'file',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    let data: any = {};
    try {
      data = JSON.parse(res.body || '{}');
    } catch {}
    if (res.status >= 200 && res.status < 300 && data?.url) {
      return { url: data.url, type: data.type === 'video' ? 'video' : item.type };
    }
    throw new Error(data?.error || 'فشل رفع المرفق');
  }

  const formData = new FormData();
  const filename = item.uri.split('/').pop() || `attachment_${Date.now()}.${item.type === 'video' ? 'mp4' : 'jpg'}`;
  const mime = item.type === 'video' ? 'video/mp4' : 'image/jpeg';
  formData.append('file', { uri: item.uri, name: filename, type: mime } as any);
  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });
  const data = await res.json();
  if (!res.ok || !data?.url) throw new Error(data?.error || 'فشل رفع المرفق');
  return { url: data.url, type: data.type === 'video' ? 'video' : item.type };
}

interface UseNewComplaintFormParams {
  visible: boolean;
  employee: EmployeeProfile;
  remainingCooldownMs: number;
  onCreated: (ticketNumber: string) => void;
  onClose: () => void;
  copy: ComplaintsCopyType;
}

export function useNewComplaintForm({
  visible,
  employee,
  remainingCooldownMs,
  onCreated,
  onClose,
  copy,
}: UseNewComplaintFormParams) {
  const isCooldownActive = remainingCooldownMs > 0;

  const [selectedProblem, setSelectedProblem] = useState<ComplaintProblemKey | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [details, setDetails] = useState('');
  const [attachments, setAttachments] = useState<LocalAttachment[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      setDropdownOpen(false);
      return;
    }
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEv, (e: KeyboardEvent) => {
      const rawH = e?.endCoordinates?.height || 0;
      const screenH = Dimensions.get('screen').height;
      const screenY = e?.endCoordinates?.screenY || 0;
      const fromScreenY = screenY > 0 && screenY < screenH ? screenH - screenY : 0;
      setKeyboardHeight(Math.max(rawH, fromScreenY));
    });
    const subHide = Keyboard.addListener(hideEv, () => setKeyboardHeight(0));
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [visible]);

  const handleClose = () => {
    Keyboard.dismiss();
    setSelectedProblem(null);
    setDropdownOpen(false);
    setDetails('');
    setAttachments([]);
    setErrorMsg('');
    onClose();
  };

  const handlePickMedia = async () => {
    if (submitting || attachments.length >= 4) return;
    Keyboard.dismiss();
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        selectionLimit: Math.max(1, 4 - attachments.length),
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.length) return;
      const picked: LocalAttachment[] = result.assets.map((a) => ({
        uri: a.uri,
        type: a.type === 'video' ? 'video' : 'image',
      }));
      setAttachments((prev) => [...prev, ...picked].slice(0, 4));
      if (errorMsg) setErrorMsg('');
    } catch {}
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (isCooldownActive || submitting) return;
    if (!selectedProblem) {
      setErrorMsg(copy.emptyIssueErr);
      return;
    }
    const trimmed = details.trim();
    if (!trimmed) {
      setErrorMsg(copy.emptyDetailsErr);
      return;
    }
    const opt = COMPLAINT_PROBLEM_OPTIONS.find((o) => o.key === selectedProblem);
    if (!opt) return;

    Keyboard.dismiss();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const uploaded: ComplaintAttachment[] = [];
      if (attachments.length > 0) {
        setUploadingMedia(true);
        for (const item of attachments) {
          const res = await uploadTicketAttachment(item);
          uploaded.push(res);
        }
        setUploadingMedia(false);
      }

      const created: any = await apiRequest('/tickets', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: employee.id,
          branch_id: employee.branch_id || undefined,
          subject: opt.subjectAr,
          category: opt.backendCategory,
          priority: selectedProblem === 'SALARY' || selectedProblem === 'ORDER_DEDUCTION' ? 'HIGH' : 'MEDIUM',
          description: trimmed,
          attachments: uploaded.length > 0 ? JSON.stringify(uploaded) : '',
        }),
        timeoutMs: 15000,
      });
      const tNum = created?.ticket_number || 'TCK';
      setSelectedProblem(null);
      setDropdownOpen(false);
      setDetails('');
      setAttachments([]);
      onCreated(tNum);
    } catch (err: any) {
      const serverMsg = err?.message || '';
      setErrorMsg(serverMsg || copy.submitFailErr);
    } finally {
      setUploadingMedia(false);
      setSubmitting(false);
    }
  };

  const selectedOpt = COMPLAINT_PROBLEM_OPTIONS.find((o) => o.key === selectedProblem) || null;

  return {
    isCooldownActive,
    selectedProblem,
    setSelectedProblem,
    dropdownOpen,
    setDropdownOpen,
    details,
    setDetails,
    attachments,
    uploadingMedia,
    submitting,
    errorMsg,
    setErrorMsg,
    keyboardHeight,
    selectedOpt,
    handleClose,
    handlePickMedia,
    handleRemoveAttachment,
    handleSubmit,
  };
}
