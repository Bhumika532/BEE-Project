import { useReducer, useMemo } from 'react';

/**
 * Action Types for Pagination useReducer (CE-2 Specification)
 */
const PAGINATION_ACTIONS = {
  SET_PAGE: 'SET_PAGE',
  SET_PAGE_SIZE: 'SET_PAGE_SIZE',
  SET_TOTAL: 'SET_TOTAL',
  NEXT_PAGE: 'NEXT_PAGE',
  PREV_PAGE: 'PREV_PAGE',
  RESET: 'RESET',
};

function paginationReducer(state, action) {
  switch (action.type) {
    case PAGINATION_ACTIONS.SET_PAGE: {
      const pageIndex = Math.max(0, action.payload);
      return { ...state, pageIndex };
    }
    case PAGINATION_ACTIONS.SET_PAGE_SIZE: {
      const pageSize = action.payload;
      return { ...state, pageSize, pageIndex: 0 };
    }
    case PAGINATION_ACTIONS.SET_TOTAL: {
      const totalItems = action.payload;
      const totalPages = Math.ceil(totalItems / state.pageSize) || 1;
      const pageIndex = Math.min(state.pageIndex, totalPages - 1);
      return { ...state, totalItems, pageIndex };
    }
    case PAGINATION_ACTIONS.NEXT_PAGE: {
      const totalPages = Math.ceil(state.totalItems / state.pageSize) || 1;
      return {
        ...state,
        pageIndex: Math.min(state.pageIndex + 1, totalPages - 1),
      };
    }
    case PAGINATION_ACTIONS.PREV_PAGE: {
      return {
        ...state,
        pageIndex: Math.max(state.pageIndex - 1, 0),
      };
    }
    case PAGINATION_ACTIONS.RESET: {
      return { ...state, pageIndex: 0 };
    }
    default:
      return state;
  }
}

/**
 * Custom React Hook: usePagination (CE-2 syllabus: useReducer + Custom Hook)
 */
export function usePagination({ initialPageSize = 10, totalItems = 0 } = {}) {
  const [state, dispatch] = useReducer(paginationReducer, {
    pageIndex: 0,
    pageSize: initialPageSize,
    totalItems,
  });

  const totalPages = useMemo(
    () => Math.ceil(state.totalItems / state.pageSize) || 1,
    [state.totalItems, state.pageSize]
  );

  const canPreviousPage = state.pageIndex > 0;
  const canNextPage = state.pageIndex < totalPages - 1;

  const setPage = (page) =>
    dispatch({ type: PAGINATION_ACTIONS.SET_PAGE, payload: page });
  const setPageSize = (size) =>
    dispatch({ type: PAGINATION_ACTIONS.SET_PAGE_SIZE, payload: size });
  const setTotal = (total) =>
    dispatch({ type: PAGINATION_ACTIONS.SET_TOTAL, payload: total });
  const nextPage = () => dispatch({ type: PAGINATION_ACTIONS.NEXT_PAGE });
  const prevPage = () => dispatch({ type: PAGINATION_ACTIONS.PREV_PAGE });
  const reset = () => dispatch({ type: PAGINATION_ACTIONS.RESET });

  return {
    pageIndex: state.pageIndex,
    pageSize: state.pageSize,
    totalItems: state.totalItems,
    totalPages,
    canPreviousPage,
    canNextPage,
    setPage,
    setPageSize,
    setTotal,
    nextPage,
    prevPage,
    reset,
  };
}

export default usePagination;
