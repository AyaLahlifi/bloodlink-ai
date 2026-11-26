import client from './client'

// Gestion des comptes par l'admin (US9).

/** → { data: [user], meta: { current_page, last_page, total } } */
export const getUsers = ({ role, page } = {}) =>
  client.get('/users', { params: { role, page } }).then((response) => response.data)

/** data : { role, center_id? } (center_id obligatoire pour responsable et personnel_medical) */
export const updateUser = (id, data) => client.patch(`/users/${id}`, data).then((response) => response.data)

export const deleteUser = (id) => client.delete(`/users/${id}`)