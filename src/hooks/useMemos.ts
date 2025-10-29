'use client'

import { useState, useEffect, useCallback, useMemo, useTransition } from 'react'
import { Memo, MemoFormData } from '@/types/memo'
import { getMemos, createMemo, updateMemo, deleteMemo, getMemoStats } from '@/actions/memos'

export const useMemos = () => {
  const [memos, setMemos] = useState<Memo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [isPending, startTransition] = useTransition()

  // 메모 로드
  useEffect(() => {
    const loadMemos = async () => {
      setLoading(true)
      try {
        const loadedMemos = await getMemos()
        setMemos(loadedMemos)
      } catch (error) {
        console.error('Failed to load memos:', error)
      } finally {
        setLoading(false)
      }
    }

    loadMemos()
  }, [])

  // 메모 생성
  const createMemoAction = useCallback((formData: MemoFormData): Promise<Memo> => {
    return new Promise((resolve, reject) => {
      startTransition(async () => {
        try {
          const newMemo = await createMemo(formData)
          setMemos(prev => [newMemo, ...prev])
          resolve(newMemo)
        } catch (error) {
          reject(error)
        }
      })
    })
  }, [])

  // 메모 업데이트
  const updateMemoAction = useCallback(
    (id: string, formData: MemoFormData): Promise<void> => {
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          try {
            const updatedMemo = await updateMemo(id, formData)
            setMemos(prev => prev.map(memo => (memo.id === id ? updatedMemo : memo)))
            resolve()
          } catch (error) {
            reject(error)
          }
        })
      })
    },
    []
  )

  // 메모 삭제
  const deleteMemoAction = useCallback((id: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      startTransition(async () => {
        try {
          await deleteMemo(id)
          setMemos(prev => prev.filter(memo => memo.id !== id))
          resolve()
        } catch (error) {
          reject(error)
        }
      })
    })
  }, [])

  // 메모 검색
  const searchMemos = useCallback((query: string): void => {
    setSearchQuery(query)
  }, [])

  // 카테고리 필터링
  const filterByCategory = useCallback((category: string): void => {
    setSelectedCategory(category)
  }, [])

  // 특정 메모 가져오기
  const getMemoById = useCallback(
    (id: string): Memo | undefined => {
      return memos.find(memo => memo.id === id)
    },
    [memos]
  )

  // 필터링된 메모 목록
  const filteredMemos = useMemo(() => {
    let filtered = memos

    // 카테고리 필터링
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(memo => memo.category === selectedCategory)
    }

    // 검색 필터링
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        memo =>
          memo.title.toLowerCase().includes(query) ||
          memo.content.toLowerCase().includes(query) ||
          memo.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    return filtered
  }, [memos, selectedCategory, searchQuery])

  // 모든 메모 삭제
  const clearAllMemos = useCallback((): Promise<void> => {
    return new Promise((resolve, reject) => {
      startTransition(async () => {
        try {
          // 모든 메모를 하나씩 삭제
          const deletePromises = memos.map(memo => deleteMemo(memo.id))
          await Promise.all(deletePromises)
          setMemos([])
          setSearchQuery('')
          setSelectedCategory('all')
          resolve()
        } catch (error) {
          reject(error)
        }
      })
    })
  }, [memos])

  // 통계 정보
  const stats = useMemo(() => {
    const totalMemos = memos.length
    const categoryCounts = memos.reduce(
      (acc, memo) => {
        acc[memo.category] = (acc[memo.category] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return {
      total: totalMemos,
      byCategory: categoryCounts,
      filtered: filteredMemos.length,
    }
  }, [memos, filteredMemos])

  return {
    // 상태
    memos: filteredMemos,
    allMemos: memos,
    loading: loading || isPending,
    searchQuery,
    selectedCategory,
    stats,

    // 메모 CRUD
    createMemo: createMemoAction,
    updateMemo: updateMemoAction,
    deleteMemo: deleteMemoAction,
    getMemoById,

    // 필터링 & 검색
    searchMemos,
    filterByCategory,

    // 유틸리티
    clearAllMemos,
  }
}
