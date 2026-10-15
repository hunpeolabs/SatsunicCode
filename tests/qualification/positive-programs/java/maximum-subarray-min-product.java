import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static java.math.BigInteger bi(long x){return java.math.BigInteger.valueOf(x);}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[] a=arr(d.get("values"));java.math.BigInteger[] prefix=new java.math.BigInteger[a.length+1];prefix[0]=bi(0);for(int i=0;i<a.length;i++)prefix[i+1]=prefix[i].add(bi(a[i]));Deque<Integer> stack=new ArrayDeque<>();java.math.BigInteger best=bi(0);for(int r=0;r<=a.length;r++){while(!stack.isEmpty()&&(r==a.length||a[stack.peek()]>=a[r])){int at=stack.pop(),left=stack.isEmpty()?-1:stack.peek();best=best.max(bi(a[at]).multiply(prefix[r].subtract(prefix[left+1])));}if(r<a.length)stack.push(r);}return best.mod(bi(1000000007)).longValue();
    }
}
