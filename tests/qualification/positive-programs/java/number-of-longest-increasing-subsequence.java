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
long[] a=arr(d.get("values"));int n=a.length;if(n==0)return "0";int[] len=new int[n];Arrays.fill(len,1);java.math.BigInteger[] ways=new java.math.BigInteger[n];Arrays.fill(ways,bi(1));int best=1;for(int i=0;i<n;i++){for(int j=0;j<i;j++)if(a[j]<a[i]){if(len[j]+1>len[i]){len[i]=len[j]+1;ways[i]=ways[j];}else if(len[j]+1==len[i])ways[i]=ways[i].add(ways[j]);}best=Math.max(best,len[i]);}java.math.BigInteger count=bi(0);for(int i=0;i<n;i++)if(len[i]==best)count=count.add(ways[i]);return count.toString();
    }
}
