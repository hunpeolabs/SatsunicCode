import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[] a=arr(d.get("numbers"));int m=a.length,size=1<<m;long[][] gcd=new long[m][m];for(int i=0;i<m;i++)for(int j=0;j<m;j++){long x=a[i],y=a[j];while(y!=0){long t=x%y;x=y;y=t;}gcd[i][j]=x;}long[] dp=new long[size];Arrays.fill(dp,-1);dp[0]=0;for(int mask=0;mask<size;mask++)if(dp[mask]>=0){int op=Integer.bitCount(mask)/2+1;for(int i=0;i<m;i++)if((mask&(1<<i))==0)for(int j=i+1;j<m;j++)if((mask&(1<<j))==0){int next=mask|(1<<i)|(1<<j);dp[next]=Math.max(dp[next],dp[mask]+op*gcd[i][j]);}}return dp[size-1];
    }
}
