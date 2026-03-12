export const PRESETS = [
  {
    label: '── Sorting ──',
    disabled: true,
  },
  {
    label: 'Bubble Sort',
    code: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

arr = [64, 34, 25, 12, 22, 11, 90]
result = bubble_sort(arr)
print(result)
`,
  },
  {
    label: 'Insertion Sort',
    code: `def insertion_sort(arr):
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key
    return arr

arr = [12, 11, 13, 5, 6]
result = insertion_sort(arr)
print(result)
`,
  },
  {
    label: 'Selection Sort',
    code: `def selection_sort(arr):
    n = len(arr)
    for i in range(n):
        min_idx = i
        for j in range(i + 1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j
        arr[i], arr[min_idx] = arr[min_idx], arr[i]
    return arr

arr = [64, 25, 12, 22, 11]
result = selection_sort(arr)
print(result)
`,
  },
  {
    label: 'Quick Sort',
    code: `def quick_sort(arr, low, high):
    if low < high:
        pi = partition(arr, low, high)
        quick_sort(arr, low, pi - 1)
        quick_sort(arr, pi + 1, high)

def partition(arr, low, high):
    pivot = arr[high]
    i = low - 1
    for j in range(low, high):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i + 1], arr[high] = arr[high], arr[i + 1]
    return i + 1

arr = [10, 7, 8, 9, 1, 5]
quick_sort(arr, 0, len(arr) - 1)
print(arr)
`,
  },
  {
    label: '── Recursion ──',
    disabled: true,
  },
  {
    label: 'Fibonacci',
    code: `def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

result = fib(5)
print("fib(5) =", result)
`,
  },
  {
    label: 'Factorial',
    code: `def factorial(n):
    if n == 0:
        return 1
    return n * factorial(n - 1)

result = factorial(6)
print("6! =", result)
`,
  },
  {
    label: 'Tower of Hanoi',
    code: `moves = []

def hanoi(n, src, dst, aux):
    if n == 1:
        moves.append((src, dst))
        return
    hanoi(n - 1, src, aux, dst)
    moves.append((src, dst))
    hanoi(n - 1, aux, dst, src)

hanoi(3, 'A', 'C', 'B')
print("Total moves:", len(moves))
for m in moves:
    print(f"  {m[0]} -> {m[1]}")
`,
  },
  {
    label: '── Trees & Graphs ──',
    disabled: true,
  },
  {
    label: 'Binary Search Tree',
    code: `class Node:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

def insert(root, val):
    if root is None:
        return Node(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root

def inorder(root, result):
    if root:
        inorder(root.left, result)
        result.append(root.val)
        inorder(root.right, result)

root = None
for val in [5, 3, 7, 1, 4, 6, 8]:
    root = insert(root, val)

result = []
inorder(root, result)
print("Inorder:", result)
`,
  },
  {
    label: 'BFS (Graph)',
    code: `from collections import deque

graph = {
    'A': ['B', 'C'],
    'B': ['D', 'E'],
    'C': ['F'],
    'D': [],
    'E': ['F'],
    'F': []
}

def bfs(graph, start):
    visited = []
    queue = deque([start])
    seen = set([start])
    while queue:
        node = queue.popleft()
        visited.append(node)
        for neighbor in graph[node]:
            if neighbor not in seen:
                seen.add(neighbor)
                queue.append(neighbor)
    return visited

result = bfs(graph, 'A')
print("BFS order:", result)
`,
  },
  {
    label: 'DFS (Graph)',
    code: `graph = {
    'A': ['B', 'C'],
    'B': ['D', 'E'],
    'C': ['F'],
    'D': [],
    'E': ['F'],
    'F': []
}

def dfs(graph, node, visited=None):
    if visited is None:
        visited = []
    visited.append(node)
    for neighbor in graph[node]:
        if neighbor not in visited:
            dfs(graph, neighbor, visited)
    return visited

result = dfs(graph, 'A')
print("DFS order:", result)
`,
  },
  {
    label: '── Data Structures ──',
    disabled: true,
  },
  {
    label: 'Stack',
    code: `stack = []

stack.append(10)
stack.append(20)
stack.append(30)
print("Stack after pushes:", stack)

top = stack.pop()
print("Popped:", top)
print("Stack after pop:", stack)
`,
  },
  {
    label: 'Queue',
    code: `queue = []

queue.append("Alice")
queue.append("Bob")
queue.append("Charlie")
print("Queue:", queue)

front = queue.pop(0)
print("Dequeued:", front)
print("Queue after dequeue:", queue)
`,
  },
  {
    label: 'Linked List (array)',
    code: `linked = [1, 2, 3, 4, 5]
print("Initial:", linked)

# insert at front
linked = [0] + linked
print("After insert at front:", linked)

# insert at position 3
linked.insert(3, 99)
print("After insert at [3]:", linked)

# remove from front
linked.pop(0)
print("After remove front:", linked)
`,
  },
]
