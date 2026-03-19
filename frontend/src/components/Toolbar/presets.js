export const PRESETS = [
  // ── Python ──────────────────────────────────────────────────────────── //
  { label: '── Python: Sorting ──', disabled: true, lang: 'python' },
  {
    label: 'Bubble Sort',
    lang: 'python',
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
    lang: 'python',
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
    lang: 'python',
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
    lang: 'python',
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
  { label: '── Python: Recursion ──', disabled: true, lang: 'python' },
  {
    label: 'Fibonacci',
    lang: 'python',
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
    lang: 'python',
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
    lang: 'python',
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
  { label: '── Python: Trees & Graphs ──', disabled: true, lang: 'python' },
  {
    label: 'Binary Search Tree',
    lang: 'python',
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
    lang: 'python',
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
    lang: 'python',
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
  { label: '── Python: Data Structures ──', disabled: true, lang: 'python' },
  {
    label: 'Stack',
    lang: 'python',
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
    lang: 'python',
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
    label: 'Linked List',
    lang: 'python',
    code: `linked = [1, 2, 3, 4, 5]
print("Initial:", linked)

linked = [0] + linked
print("After insert at front:", linked)

linked.insert(3, 99)
print("After insert at [3]:", linked)

linked.pop(0)
print("After remove front:", linked)
`,
  },

  // ── Python: LeetCode ────────────────────────────────────────────────── //
  { label: '── Python: LeetCode ──', disabled: true, lang: 'python' },
  {
    label: 'Two Sum (Sorted)',
    lang: 'python',
    code: `def two_sum(nums, target):
    left = 0
    right = len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target:
            return [left, right]
        elif s < target:
            left = left + 1
        else:
            right = right - 1
    return []

nums = [1, 2, 3, 4, 6, 8, 11]
result = two_sum(nums, 10)
print("Indices:", result)
`,
  },
  {
    label: 'Max Subarray (Sliding Window)',
    lang: 'python',
    code: `def max_subarray_sum(nums, k):
    left = 0
    right = k - 1
    window_sum = sum(nums[:k])
    max_sum = window_sum
    for right in range(k, len(nums)):
        left = right - k + 1
        window_sum = window_sum + nums[right] - nums[left - 1]
        max_sum = max(max_sum, window_sum)
    return max_sum

nums = [2, 1, 5, 1, 3, 2]
result = max_subarray_sum(nums, 3)
print("Max sum:", result)
`,
  },
  {
    label: 'Coin Change (DP)',
    lang: 'python',
    code: `def coin_change(coins, amount):
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for i in range(1, amount + 1):
        for c in coins:
            if c <= i:
                dp[i] = min(dp[i], dp[i - c] + 1)
    return dp[amount] if dp[amount] <= amount else -1

coins = [1, 3, 4]
result = coin_change(coins, 6)
print("Min coins:", result)
`,
  },
  {
    label: 'Reverse Linked List',
    lang: 'python',
    code: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def reverse_list(head):
    prev = None
    current = head
    while current:
        next_node = current.next
        current.next = prev
        prev = current
        current = next_node
    return prev

# Build: 1 -> 2 -> 3 -> 4 -> 5
head = ListNode(1, ListNode(2, ListNode(3, ListNode(4, ListNode(5)))))
result = reverse_list(head)

# Collect result
vals = []
node = result
while node:
    vals.append(node.val)
    node = node.next
print("Reversed:", vals)
`,
  },
  {
    label: 'Binary Tree Level Order',
    lang: 'python',
    code: `from collections import deque

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def level_order(root):
    if not root:
        return []
    result = []
    queue = deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(level)
    return result

root = TreeNode(3,
    TreeNode(9),
    TreeNode(20, TreeNode(15), TreeNode(7))
)
print("Levels:", level_order(root))
`,
  },
  {
    label: 'Climbing Stairs (DP)',
    lang: 'python',
    code: `def climb_stairs(n):
    dp = [0] * (n + 1)
    dp[0] = 1
    dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]

result = climb_stairs(7)
print("Ways to climb:", result)
`,
  },

  {
    label: 'Subsets (Backtracking)',
    lang: 'python',
    code: `def subsets(nums):
    result = []
    path = []
    def backtrack(start):
        result.append(list(path))
        for i in range(start, len(nums)):
            path.append(nums[i])
            backtrack(i + 1)
            path.pop()
    backtrack(0)
    return result

ans = subsets([1, 2, 3])
print("Subsets:", ans)
`,
  },
  {
    label: 'Valid Anagram (HashMap)',
    lang: 'python',
    code: `def is_anagram(s, t):
    if len(s) != len(t):
        return False
    count = {}
    for c in s:
        count[c] = count.get(c, 0) + 1
    for c in t:
        count[c] = count.get(c, 0) - 1
        if count[c] < 0:
            return False
    return True

result = is_anagram("anagram", "nagaram")
print("Is anagram:", result)
`,
  },
  {
    label: 'Range Sum (Prefix Sum)',
    lang: 'python',
    code: `def range_sum(nums, queries):
    prefix_sum = [0]
    for num in nums:
        prefix_sum.append(prefix_sum[-1] + num)
    results = []
    for left, right in queries:
        results.append(prefix_sum[right + 1] - prefix_sum[left])
    return results

nums = [1, 2, 3, 4, 5, 6]
queries = [(1, 3), (0, 5), (2, 4)]
print("Sums:", range_sum(nums, queries))
`,
  },

  // ── Python: Divide & Conquer ────────────────────────────────────────── //
  { label: '── Python: Divide & Conquer ──', disabled: true, lang: 'python' },
  {
    label: 'Merge Sort',
    lang: 'python',
    code: `def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge(left, right)

def merge(left, right):
    result = []
    i = 0
    j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i = i + 1
        else:
            result.append(right[j])
            j = j + 1
    while i < len(left):
        result.append(left[i])
        i = i + 1
    while j < len(right):
        result.append(right[j])
        j = j + 1
    return result

arr = [38, 27, 43, 3, 9, 82, 10]
sorted_arr = merge_sort(arr)
print("Sorted:", sorted_arr)
`,
  },
  {
    label: 'Quick Sort',
    lang: 'python',
    code: `def quick_sort(arr, low, high):
    if low < high:
        pivot_idx = partition(arr, low, high)
        quick_sort(arr, low, pivot_idx - 1)
        quick_sort(arr, pivot_idx + 1, high)

def partition(arr, low, high):
    pivot = arr[high]
    i = low - 1
    for j in range(low, high):
        if arr[j] < pivot:
            i = i + 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i + 1], arr[high] = arr[high], arr[i + 1]
    return i + 1

arr = [10, 7, 8, 9, 1, 5]
quick_sort(arr, 0, len(arr) - 1)
print("Sorted:", arr)
`,
  },
  {
    label: 'Binary Search',
    lang: 'python',
    code: `def binary_search(arr, target):
    left = 0
    right = len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

arr = [1, 3, 5, 7, 9, 11, 13, 15, 17]
idx = binary_search(arr, 11)
print("Found at index:", idx)
`,
  },

  // ── Java ────────────────────────────────────────────────────────────── //
  { label: '── Java: Sorting ──', disabled: true, lang: 'java' },
  {
    label: 'Bubble Sort',
    lang: 'java',
    code: `import java.util.Arrays;

public class Main {
    static void bubbleSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++) {
            for (int j = 0; j < n - i - 1; j++) {
                if (arr[j] > arr[j + 1]) {
                    int tmp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = tmp;
                }
            }
        }
    }

    public static void main(String[] args) {
        int[] arr = {64, 34, 25, 12, 22, 11, 90};
        bubbleSort(arr);
        System.out.println(Arrays.toString(arr));
    }
}
`,
  },
  {
    label: 'Insertion Sort',
    lang: 'java',
    code: `import java.util.Arrays;

public class Main {
    static void insertionSort(int[] arr) {
        for (int i = 1; i < arr.length; i++) {
            int key = arr[i];
            int j = i - 1;
            while (j >= 0 && arr[j] > key) {
                arr[j + 1] = arr[j];
                j--;
            }
            arr[j + 1] = key;
        }
    }

    public static void main(String[] args) {
        int[] arr = {12, 11, 13, 5, 6};
        insertionSort(arr);
        System.out.println(Arrays.toString(arr));
    }
}
`,
  },
  {
    label: 'Merge Sort',
    lang: 'java',
    code: `import java.util.Arrays;

public class Main {
    static void merge(int[] arr, int l, int m, int r) {
        int n1 = m - l + 1;
        int n2 = r - m;
        int[] L = new int[n1];
        int[] R = new int[n2];
        for (int i = 0; i < n1; i++) {
            L[i] = arr[l + i];
        }
        for (int j = 0; j < n2; j++) {
            R[j] = arr[m + 1 + j];
        }
        int i = 0;
        int j = 0;
        int k = l;
        while (i < n1 && j < n2) {
            if (L[i] <= R[j]) {
                arr[k] = L[i];
                k++;
                i++;
            } else {
                arr[k] = R[j];
                k++;
                j++;
            }
        }
        while (i < n1) {
            arr[k] = L[i];
            k++;
            i++;
        }
        while (j < n2) {
            arr[k] = R[j];
            k++;
            j++;
        }
    }

    static void mergeSort(int[] arr, int l, int r) {
        if (l < r) {
            int m = (l + r) / 2;
            mergeSort(arr, l, m);
            mergeSort(arr, m + 1, r);
            merge(arr, l, m, r);
        }
    }

    public static void main(String[] args) {
        int[] arr = {38, 27, 43, 3, 9, 82, 10};
        mergeSort(arr, 0, arr.length - 1);
        System.out.println(Arrays.toString(arr));
    }
}
`,
  },
  { label: '── Java: Trees & Algorithms ──', disabled: true, lang: 'java' },
  {
    label: 'Post-order Traversal',
    lang: 'java',
    code: `import java.util.Stack;

public class Main {
    static class Node {
        int val;
        Node left, right;
        Node(int v) { val = v; }
    }

    static void postorder(Node root) {
        if (root == null) return;
        Stack<Node> s1 = new Stack<>();
        Stack<Node> s2 = new Stack<>();
        s1.push(root);
        while (!s1.isEmpty()) {
            Node node = s1.pop();
            s2.push(node);
            if (node.left != null) s1.push(node.left);
            if (node.right != null) s1.push(node.right);
        }
        StringBuilder sb = new StringBuilder();
        while (!s2.isEmpty()) {
            sb.append(s2.pop().val).append(" ");
        }
        System.out.println("Post-order: " + sb.toString().trim());
    }

    public static void main(String[] args) {
        Node root = new Node(1);
        root.left = new Node(2);
        root.right = new Node(3);
        root.left.left = new Node(4);
        root.left.right = new Node(5);
        postorder(root);
    }
}
`,
  },
  {
    label: 'Stack Transfer',
    lang: 'java',
    code: `import java.util.Stack;

public class Main {
    public static void main(String[] args) {
        Stack<Integer> original = new Stack<>();
        Stack<Integer> reversed = new Stack<>();

        original.push(1);
        original.push(2);
        original.push(3);
        original.push(4);
        System.out.println("Original: " + original);

        while (!original.isEmpty()) {
            reversed.push(original.pop());
        }
        System.out.println("Reversed: " + reversed);
    }
}
`,
  },
  { label: '── Java: Data Structures ──', disabled: true, lang: 'java' },
  {
    label: 'Stack',
    lang: 'java',
    code: `import java.util.Stack;

public class Main {
    public static void main(String[] args) {
        Stack<Integer> stack = new Stack<>();

        stack.push(10);
        stack.push(20);
        stack.push(30);
        System.out.println("Stack: " + stack);

        int top = stack.pop();
        System.out.println("Popped: " + top);
        System.out.println("Stack after pop: " + stack);
    }
}
`,
  },
  {
    label: 'Queue',
    lang: 'java',
    code: `import java.util.LinkedList;
import java.util.Queue;

public class Main {
    public static void main(String[] args) {
        Queue<String> queue = new LinkedList<>();

        queue.add("Alice");
        queue.add("Bob");
        queue.add("Charlie");
        System.out.println("Queue: " + queue);

        String front = queue.poll();
        System.out.println("Dequeued: " + front);
        System.out.println("Queue after dequeue: " + queue);
    }
}
`,
  },
  {
    label: 'Fibonacci',
    lang: 'java',
    code: `public class Main {
    static int fib(int n) {
        if (n <= 1) return n;
        return fib(n - 1) + fib(n - 2);
    }

    public static void main(String[] args) {
        System.out.println("fib(7) = " + fib(7));
    }
}
`,
  },
  {
    label: 'Linked List',
    lang: 'java',
    code: `public class Main {
    static class Node {
        int val;
        Node next;
        Node(int v) { val = v; }
    }

    static void print(Node head) {
        StringBuilder sb = new StringBuilder("[");
        for (Node n = head; n != null; n = n.next) {
            sb.append(n.val);
            if (n.next != null) sb.append(" -> ");
        }
        sb.append("]");
        System.out.println(sb);
    }

    public static void main(String[] args) {
        Node head = new Node(1);
        head.next = new Node(2);
        head.next.next = new Node(3);
        head.next.next.next = new Node(4);

        System.out.print("Initial: "); print(head);

        // Insert at front
        Node newHead = new Node(0);
        newHead.next = head;
        head = newHead;
        System.out.print("After insert at front: "); print(head);
    }
}
`,
  },

  { label: '── Java: Medium DSA ──', disabled: true, lang: 'java' },
  {
    label: 'Valid Parentheses',
    lang: 'java',
    code: `import java.util.Stack;

public class Main {
    static boolean isValid(String s) {
        Stack<Integer> stack = new Stack<>();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '(' || c == '[' || c == '{') {
                stack.push((int) c);
            } else {
                if (stack.isEmpty()) {
                    return false;
                }
                int top = stack.pop();
                if (c == ')' && top != '(') {
                    return false;
                }
                if (c == ']' && top != '[') {
                    return false;
                }
                if (c == '}' && top != '{') {
                    return false;
                }
            }
        }
        return stack.isEmpty();
    }

    public static void main(String[] args) {
        System.out.println(isValid("({[]})")); // true
        System.out.println(isValid("([)]"));   // false
        System.out.println(isValid("{[]}"));   // true
    }
}
`,
  },
  {
    label: 'Queue via Two Stacks',
    lang: 'java',
    code: `import java.util.Stack;

public class Main {
    static void enqueue(Stack<Integer> inbox, int x) {
        inbox.push(x);
        System.out.println("enqueued " + x);
    }

    static int dequeue(Stack<Integer> inbox, Stack<Integer> outbox) {
        if (outbox.isEmpty()) {
            while (!inbox.isEmpty()) {
                outbox.push(inbox.pop());
            }
        }
        return outbox.pop();
    }

    public static void main(String[] args) {
        Stack<Integer> inbox  = new Stack<>();
        Stack<Integer> outbox = new Stack<>();

        enqueue(inbox, 1);
        enqueue(inbox, 2);
        enqueue(inbox, 3);
        System.out.println("dequeue: " + dequeue(inbox, outbox)); // 1
        enqueue(inbox, 4);
        System.out.println("dequeue: " + dequeue(inbox, outbox)); // 2
        System.out.println("dequeue: " + dequeue(inbox, outbox)); // 3
        System.out.println("dequeue: " + dequeue(inbox, outbox)); // 4
    }
}
`,
  },
  {
    label: 'Max Depth of Binary Tree',
    lang: 'java',
    code: `public class Main {
    static class Node {
        int val;
        Node left, right;
        Node(int v) { val = v; }
    }

    static int maxDepth(Node root) {
        if (root == null) {
            return 0;
        }
        int left   = maxDepth(root.left);
        int right  = maxDepth(root.right);
        int result = (left > right) ? left + 1 : right + 1;
        return result;
    }

    public static void main(String[] args) {
        Node root = new Node(3);
        root.left = new Node(9);
        root.right = new Node(20);
        root.right.left  = new Node(15);
        root.right.right = new Node(7);
        System.out.println("Max depth: " + maxDepth(root)); // 3
    }
}
`,
  },
  {
    label: 'Sort Colors (Dutch Flag)',
    lang: 'java',
    code: `import java.util.Arrays;

public class Main {
    static void sortColors(int[] arr) {
        int low  = 0;
        int mid  = 0;
        int high = arr.length - 1;
        while (mid <= high) {
            if (arr[mid] == 0) {
                int tmp = arr[low];
                arr[low] = arr[mid];
                arr[mid] = tmp;
                low++;
                mid++;
            } else if (arr[mid] == 1) {
                mid++;
            } else {
                int tmp = arr[mid];
                arr[mid] = arr[high];
                arr[high] = tmp;
                high--;
            }
        }
    }

    public static void main(String[] args) {
        int[] arr = {2, 0, 2, 1, 1, 0};
        sortColors(arr);
        System.out.println(Arrays.toString(arr)); // [0,0,1,1,2,2]
    }
}
`,
  },

  // ── Java: LeetCode ──────────────────────────────────────────────────── //
  { label: '── Java: LeetCode ──', disabled: true, lang: 'java' },
  {
    label: 'Two Sum (Sorted)',
    lang: 'java',
    code: `import java.util.Arrays;

public class Main {
    static int[] twoSum(int[] nums, int target) {
        int left = 0;
        int right = nums.length - 1;
        while (left < right) {
            int sum = nums[left] + nums[right];
            if (sum == target) {
                return new int[]{left, right};
            } else if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
        return new int[]{};
    }

    public static void main(String[] args) {
        int[] nums = {1, 2, 3, 4, 6, 8, 11};
        int[] result = twoSum(nums, 10);
        System.out.println(Arrays.toString(result));
    }
}
`,
  },
  {
    label: 'Coin Change (DP)',
    lang: 'java',
    code: `public class Main {
    static int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        for (int i = 1; i <= amount; i++) {
            dp[i] = amount + 1;
        }
        dp[0] = 0;
        for (int i = 1; i <= amount; i++) {
            for (int j = 0; j < coins.length; j++) {
                int c = coins[j];
                if (c <= i) {
                    int prev = dp[i - c] + 1;
                    if (prev < dp[i]) {
                        dp[i] = prev;
                    }
                }
            }
        }
        int ans = dp[amount];
        if (ans > amount) ans = -1;
        return ans;
    }

    public static void main(String[] args) {
        int[] coins = {1, 3, 4};
        int result = coinChange(coins, 6);
        System.out.println("Min coins: " + result);
    }
}
`,
  },
  {
    label: 'BFS (Graph)',
    lang: 'java',
    code: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Map<String, List<String>> graph = new HashMap<>();
        graph.put("A", Arrays.asList("B", "C"));
        graph.put("B", Arrays.asList("D"));
        graph.put("C", Arrays.asList("D", "E"));
        graph.put("D", Arrays.asList());
        graph.put("E", Arrays.asList());

        Set<String> visited = new HashSet<>();
        Queue<String> queue = new LinkedList<>();
        queue.add("A");
        visited.add("A");

        while (!queue.isEmpty()) {
            String node = queue.poll();
            for (String neighbor : graph.get(node)) {
                if (!visited.contains(neighbor)) {
                    visited.add(neighbor);
                    queue.add(neighbor);
                }
            }
        }
        System.out.println("Visited: " + visited);
    }
}
`,
  },
  {
    label: 'Climbing Stairs (DP)',
    lang: 'java',
    code: `public class Main {
    public static void main(String[] args) {
        int n = 7;
        int[] dp = new int[n + 1];
        dp[0] = 1;
        dp[1] = 1;
        for (int i = 2; i <= n; i++) {
            dp[i] = dp[i - 1] + dp[i - 2];
        }
        System.out.println("Ways to climb: " + dp[n]);
    }
}
`,
  },
  {
    label: 'Sliding Window Max Sum',
    lang: 'java',
    code: `public class Main {
    public static void main(String[] args) {
        int[] nums = {2, 1, 5, 1, 3, 2};
        int k = 3;
        int left = 0;
        int right = k - 1;
        int windowSum = 0;
        for (int j = 0; j < k; j++) {
            windowSum = windowSum + nums[j];
        }
        int maxSum = windowSum;
        for (right = k; right < nums.length; right++) {
            left = right - k + 1;
            windowSum = windowSum + nums[right] - nums[left - 1];
            if (windowSum > maxSum) {
                maxSum = windowSum;
            }
        }
        System.out.println("Max sum: " + maxSum);
    }
}
`,
  },

  {
    label: 'Subsets (Backtracking)',
    lang: 'java',
    code: `import java.util.*;

public class Main {
    static List<List<Integer>> result = new ArrayList<>();

    static void backtrack(int[] nums, int start, List<Integer> path) {
        result.add(new ArrayList<>(path));
        for (int i = start; i < nums.length; i++) {
            path.add(nums[i]);
            backtrack(nums, i + 1, path);
            path.remove(path.size() - 1);
        }
    }

    public static void main(String[] args) {
        int[] nums = {1, 2, 3};
        List<Integer> path = new ArrayList<>();
        backtrack(nums, 0, path);
        System.out.println("Subsets: " + result);
    }
}
`,
  },
  {
    label: 'Valid Anagram (HashMap)',
    lang: 'java',
    code: `import java.util.*;

public class Main {
    static boolean isAnagram(String s, String t) {
        if (s.length() != t.length()) return false;
        Map<Character, Integer> count = new HashMap<>();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            count.put(c, count.getOrDefault(c, 0) + 1);
        }
        for (int i = 0; i < t.length(); i++) {
            char c = t.charAt(i);
            count.put(c, count.getOrDefault(c, 0) - 1);
            if (count.get(c) < 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        boolean result = isAnagram("anagram", "nagaram");
        System.out.println("Is anagram: " + result);
    }
}
`,
  },

  // ── Java: Divide & Conquer ──────────────────────────────────────────── //
  { label: '── Java: Divide & Conquer ──', disabled: true, lang: 'java' },
  {
    label: 'Merge Sort (D&C)',
    lang: 'java',
    code: `import java.util.Arrays;

public class Main {
    static void mergeSort(int[] arr, int lo, int hi) {
        if (lo < hi) {
            int mid = (lo + hi) / 2;
            mergeSort(arr, lo, mid);
            mergeSort(arr, mid + 1, hi);
            merge(arr, lo, mid, hi);
        }
    }

    static void merge(int[] arr, int lo, int mid, int hi) {
        int n1 = mid - lo + 1;
        int n2 = hi - mid;
        int[] L = new int[n1];
        int[] R = new int[n2];
        int idx = 0;
        while (idx < n1) {
            L[idx] = arr[lo + idx];
            idx++;
        }
        idx = 0;
        while (idx < n2) {
            R[idx] = arr[mid + 1 + idx];
            idx++;
        }
        int i = 0;
        int j = 0;
        int k = lo;
        while (i < n1 && j < n2) {
            if (L[i] <= R[j]) {
                arr[k] = L[i];
                i++;
            } else {
                arr[k] = R[j];
                j++;
            }
            k++;
        }
        while (i < n1) {
            arr[k] = L[i];
            i++;
            k++;
        }
        while (j < n2) {
            arr[k] = R[j];
            j++;
            k++;
        }
    }

    public static void main(String[] args) {
        int[] arr = {38, 27, 43, 3, 9, 82, 10};
        mergeSort(arr, 0, arr.length - 1);
        System.out.println(Arrays.toString(arr));
    }
}
`,
  },
  {
    label: 'Binary Search (D&C)',
    lang: 'java',
    code: `public class Main {
    static int binarySearch(int[] arr, int target) {
        int left = 0;
        int right = arr.length - 1;
        while (left <= right) {
            int mid = (left + right) / 2;
            if (arr[mid] == target) {
                return mid;
            } else if (arr[mid] < target) {
                left = mid + 1;
            } else {
                right = mid - 1;
            }
        }
        return -1;
    }

    public static void main(String[] args) {
        int[] arr = {1, 3, 5, 7, 9, 11, 13, 15, 17};
        int idx = binarySearch(arr, 11);
        System.out.println("Found at index: " + idx);
    }
}
`,
  },
  {
    label: 'Quick Sort (D&C)',
    lang: 'java',
    code: `import java.util.Arrays;

public class Main {
    static void quickSort(int[] arr, int low, int high) {
        if (low < high) {
            int pi = partition(arr, low, high);
            quickSort(arr, low, pi - 1);
            quickSort(arr, pi + 1, high);
        }
    }

    static int partition(int[] arr, int low, int high) {
        int pivot = arr[high];
        int i = low - 1;
        for (int j = low; j < high; j++) {
            if (arr[j] < pivot) {
                i++;
                int tmp = arr[i];
                arr[i] = arr[j];
                arr[j] = tmp;
            }
        }
        int tmp = arr[i + 1];
        arr[i + 1] = arr[high];
        arr[high] = tmp;
        return i + 1;
    }

    public static void main(String[] args) {
        int[] arr = {10, 7, 8, 9, 1, 5};
        quickSort(arr, 0, arr.length - 1);
        System.out.println(Arrays.toString(arr));
    }
}
`,
  },

  // ── C++ ─────────────────────────────────────────────────────────────── //
  { label: '── C++: Sorting ──', disabled: true, lang: 'cpp' },
  {
    label: 'Bubble Sort',
    lang: 'cpp',
    code: `#include <iostream>
#include <vector>
using namespace std;

void bubbleSort(vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                swap(arr[j], arr[j + 1]);
            }
        }
    }
}

int main() {
    vector<int> arr = {64, 34, 25, 12, 22, 11, 90};
    bubbleSort(arr);
    for (int x : arr) cout << x << " ";
    cout << endl;
    return 0;
}
`,
  },
  {
    label: 'Insertion Sort',
    lang: 'cpp',
    code: `#include <iostream>
#include <vector>
using namespace std;

void insertionSort(vector<int>& arr) {
    for (int i = 1; i < (int)arr.size(); i++) {
        int key = arr[i];
        int j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

int main() {
    vector<int> arr = {12, 11, 13, 5, 6};
    insertionSort(arr);
    for (int x : arr) cout << x << " ";
    cout << endl;
    return 0;
}
`,
  },
  { label: '── C++: Data Structures ──', disabled: true, lang: 'cpp' },
  {
    label: 'Stack',
    lang: 'cpp',
    code: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    stack<int> s;

    s.push(10);
    s.push(20);
    s.push(30);
    cout << "Top: " << s.top() << endl;

    s.pop();
    cout << "After pop, top: " << s.top() << endl;
    cout << "Size: " << s.size() << endl;
    return 0;
}
`,
  },
  {
    label: 'Queue',
    lang: 'cpp',
    code: `#include <iostream>
#include <queue>
#include <string>
using namespace std;

int main() {
    queue<string> q;

    q.push("Alice");
    q.push("Bob");
    q.push("Charlie");
    cout << "Front: " << q.front() << endl;

    q.pop();
    cout << "After dequeue, front: " << q.front() << endl;
    cout << "Size: " << q.size() << endl;
    return 0;
}
`,
  },
  {
    label: 'Fibonacci',
    lang: 'cpp',
    code: `#include <iostream>
using namespace std;

int fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}

int main() {
    cout << "fib(7) = " << fib(7) << endl;
    return 0;
}
`,
  },
  {
    label: 'Linked List',
    lang: 'cpp',
    code: `#include <iostream>
using namespace std;

struct Node {
    int val;
    Node* next;
    Node(int v) : val(v), next(nullptr) {}
};

void print(Node* head) {
    for (Node* n = head; n != nullptr; n = n->next) {
        cout << n->val;
        if (n->next) cout << " -> ";
    }
    cout << endl;
}

int main() {
    Node* head = new Node(1);
    head->next = new Node(2);
    head->next->next = new Node(3);
    head->next->next->next = new Node(4);

    cout << "Initial: "; print(head);

    // Insert at front
    Node* newHead = new Node(0);
    newHead->next = head;
    head = newHead;
    cout << "After insert: "; print(head);

    return 0;
}
`,
  },
]
